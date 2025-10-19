import { useQuery, useMutation } from '@tanstack/react-query';
import { useOfflineMode } from './use-offline-mode';
import { useSync } from './use-sync';
import { localDB } from '../services/db/LocalDatabase';
import { syncQueue } from '../services/sync/SyncQueue';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { type ServiceOrder, type InsertServiceOrder } from '@shared/schema';
import { nanoid } from 'nanoid';

export function useOfflineServiceOrders() {
  const { isOffline, isOfflineSupported } = useOfflineMode();
  const { refreshPendingCount } = useSync();

  const { data: serviceOrders = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/service-orders'],
    queryFn: (isOffline && isOfflineSupported)
      ? async () => {
          const localServiceOrders = await localDB.getAllServiceOrders();
          const cachedServiceOrders = await localDB.getCachedServiceOrders();
          
          const local = localServiceOrders.map(so => ({
            id: so._serverId || so._localId as any,
            clientId: so.clientId,
            technicianId: so.technicianId,
            vehicle: so.vehicle,
            plate: so.plate,
            chassis: so.chassis,
            serviceType: so.serviceType,
            workedParts: so.workedParts,
            awCount: so.awCount,
            serviceValue: so.serviceValue,
            adminValue: so.adminValue,
            status: so.status,
            date: new Date(so.date),
            images: so.images,
            notes: so.notes,
            createdAt: new Date(so.createdAt),
            _isSynced: so._serverId !== null,
            _localId: so._localId
          }));
          
          const cached = cachedServiceOrders.map(so => ({
            id: so.id,
            clientId: so.clientId,
            technicianId: so.technicianId,
            vehicle: so.vehicle,
            plate: so.plate,
            chassis: so.chassis,
            serviceType: so.serviceType,
            workedParts: so.workedParts,
            awCount: so.awCount,
            serviceValue: so.serviceValue,
            adminValue: so.adminValue,
            status: so.status,
            date: new Date(so.date),
            images: so.images,
            notes: so.notes,
            createdAt: new Date(so.createdAt),
            _isSynced: true
          }));
          
          const serverIds = new Set(local.filter(so => so._isSynced).map(so => so.id));
          const uniqueCached = cached.filter(so => !serverIds.has(so.id));
          
          return [...local, ...uniqueCached];
        }
      : undefined,
    staleTime: (isOffline && isOfflineSupported) ? Infinity : 1000 * 60 * 5,
  });

  const createServiceOrderMutation = useMutation({
    networkMode: 'always',
    mutationFn: async (data: InsertServiceOrder) => {
      console.log('[useOfflineServiceOrders] ========== CREATE SERVICE ORDER START ==========');
      console.log('[useOfflineServiceOrders] Received data:', {
        ...data,
        images: data.images ? `[${data.images.length} chars]` : null
      });
      console.log('[useOfflineServiceOrders] isOffline:', isOffline, 'isOfflineSupported:', isOfflineSupported);
      
      if (isOffline && isOfflineSupported) {
        console.log('[useOfflineServiceOrders] ✓ Offline mode - creating local service order');
        const now = Date.now();
        
        const orderData = {
          _serverId: null,
          clientId: data.clientId,
          clientLocalId: null,
          technicianId: data.technicianId || null,
          vehicle: data.vehicle,
          plate: data.plate || null,
          chassis: data.chassis || null,
          serviceType: data.serviceType,
          workedParts: data.workedParts || null,
          awCount: data.awCount || null,
          serviceValue: data.serviceValue ?? null,
          adminValue: data.adminValue || null,
          status: data.status || 'in_progress',
          date: data.date ? new Date(data.date).getTime() : now,
          images: data.images || null,
          notes: data.notes || null,
          createdAt: now
        };
        
        console.log('[useOfflineServiceOrders] Prepared order data for LocalDB');
        console.log('[useOfflineServiceOrders] Calling localDB.addServiceOrder...');
        
        try {
          const newServiceOrder = await localDB.addServiceOrder(orderData);
          console.log('[useOfflineServiceOrders] ✓ LocalDB returned successfully:', newServiceOrder._localId);
          
          console.log('[useOfflineServiceOrders] Refreshing pending count...');
          await refreshPendingCount();
          console.log('[useOfflineServiceOrders] ✓ Pending count refreshed');
          
          const result = { 
            id: newServiceOrder._localId as any, 
            ...data, 
            date: new Date(newServiceOrder.date),
            createdAt: new Date(now),
            _isSynced: false
          };
          
          console.log('[useOfflineServiceOrders] ✓ Returning offline result:', result.id);
          console.log('[useOfflineServiceOrders] ========== CREATE SERVICE ORDER SUCCESS (OFFLINE) ==========');
          return result;
        } catch (error) {
          console.error('[useOfflineServiceOrders] ❌ LocalDB.addServiceOrder failed:',  error);
          console.error('[useOfflineServiceOrders] Error details:', error instanceof Error ? error.message : String(error));
          console.error('[useOfflineServiceOrders] ========== CREATE SERVICE ORDER FAILED ==========');
          throw error;
        }
      }

      console.log('[useOfflineServiceOrders] Online mode - creating server service order');
      try {
        const res = await apiRequest('/api/service-orders', 'POST', data);
        const result = await res.json();
        console.log('[useOfflineServiceOrders] ✓ Server returned:', result.id);
        console.log('[useOfflineServiceOrders] ========== CREATE SERVICE ORDER SUCCESS (ONLINE) ==========');
        return result;
      } catch (error) {
        console.error('[useOfflineServiceOrders] ❌ Server request failed:', error);
        console.error('[useOfflineServiceOrders] ========== CREATE SERVICE ORDER FAILED ==========');
        throw error;
      }
    },
    onSuccess: async (data) => {
      console.log('[useOfflineServiceOrders] Mutation onSuccess called, invalidating queries');
      await queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/dashboard-stats'] });
      
      // Force refetch to immediately show offline-created items
      if (isOffline && isOfflineSupported) {
        console.log('[useOfflineServiceOrders] Force refetching after offline create');
        await queryClient.refetchQueries({ queryKey: ['/api/service-orders'] });
      }
    },
    onError: (error) => {
      console.error('[useOfflineServiceOrders] Mutation onError called:', error);
    }
  });

  const updateServiceOrderMutation = useMutation({
    networkMode: 'always',
    mutationFn: async ({ id, data }: { id: number | string; data: Partial<InsertServiceOrder> }) => {
      if (isOffline && isOfflineSupported) {
        await localDB.updateServiceOrder(id.toString(), {
          clientId: data.clientId,
          vehicle: data.vehicle,
          plate: data.plate,
          chassis: data.chassis,
          serviceType: data.serviceType,
          workedParts: data.workedParts,
          awCount: data.awCount,
          serviceValue: data.serviceValue,
          adminValue: data.adminValue,
          status: data.status,
          date: data.date ? new Date(data.date).getTime() : undefined,
          images: data.images,
          notes: data.notes
        });

        await refreshPendingCount();
        return { id, ...data };
      }

      const res = await apiRequest(`/api/service-orders/${id}`, 'PATCH', data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/dashboard-stats'] });
      
      // Force refetch to immediately show updates
      if (isOffline && isOfflineSupported) {
        await queryClient.refetchQueries({ queryKey: ['/api/service-orders'] });
      }
    },
  });

  const deleteServiceOrderMutation = useMutation({
    networkMode: 'always',
    mutationFn: async (id: number | string) => {
      if (isOffline && isOfflineSupported) {
        await localDB.deleteServiceOrder(id.toString());
        await refreshPendingCount();
        return { id };
      }

      const res = await apiRequest(`/api/service-orders/${id}`, 'DELETE');
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/dashboard-stats'] });
      
      // Force refetch to immediately show deletions
      if (isOffline && isOfflineSupported) {
        await queryClient.refetchQueries({ queryKey: ['/api/service-orders'] });
      }
    },
  });

  return {
    serviceOrders,
    isLoading,
    createServiceOrder: createServiceOrderMutation,
    updateServiceOrder: updateServiceOrderMutation,
    deleteServiceOrder: deleteServiceOrderMutation,
    isOffline: isOffline && isOfflineSupported,
    isOfflineSupported
  };
}
