import { useQuery, useMutation } from '@tanstack/react-query';
import { useOfflineMode } from './use-offline-mode';
import { useSync } from './use-sync';
import { localDB } from '../services/db/LocalDatabase';
import { syncQueue } from '../services/sync/SyncQueue';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { type ServiceOrder, type InsertServiceOrder } from '@shared/schema';
import { nanoid } from 'nanoid';

export function useOfflineServiceOrders() {
  const { isOffline } = useOfflineMode();
  const { refreshPendingCount } = useSync();

  const { data: serviceOrders = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/service-orders'],
    queryFn: isOffline 
      ? async () => {
          const localServiceOrders = await localDB.getAllServiceOrders();
          return localServiceOrders.map(so => ({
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
        }
      : undefined,
    staleTime: isOffline ? Infinity : 1000 * 60 * 5,
  });

  const createServiceOrderMutation = useMutation({
    mutationFn: async (data: InsertServiceOrder) => {
      if (isOffline) {
        const now = Date.now();
        
        const newServiceOrder = await localDB.addServiceOrder({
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
        });

        await refreshPendingCount();
        
        return { 
          id: newServiceOrder._localId as any, 
          ...data, 
          date: new Date(newServiceOrder.date),
          createdAt: new Date(now),
          _isSynced: false
        };
      }

      const res = await apiRequest('/api/service-orders', 'POST', data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard-stats'] });
    },
  });

  const updateServiceOrderMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number | string; data: Partial<InsertServiceOrder> }) => {
      if (isOffline) {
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard-stats'] });
    },
  });

  const deleteServiceOrderMutation = useMutation({
    mutationFn: async (id: number | string) => {
      if (isOffline) {
        await localDB.deleteServiceOrder(id.toString());
        await refreshPendingCount();
        return { id };
      }

      const res = await apiRequest(`/api/service-orders/${id}`, 'DELETE');
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard-stats'] });
    },
  });

  return {
    serviceOrders,
    isLoading,
    createServiceOrder: createServiceOrderMutation,
    updateServiceOrder: updateServiceOrderMutation,
    deleteServiceOrder: deleteServiceOrderMutation,
    isOffline
  };
}
