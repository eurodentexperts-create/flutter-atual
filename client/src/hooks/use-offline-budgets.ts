import { useQuery, useMutation } from '@tanstack/react-query';
import { useOfflineMode } from './use-offline-mode';
import { useSync } from './use-sync';
import { localDB } from '../services/db/LocalDatabase';
import { syncQueue } from '../services/sync/SyncQueue';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { type Budget, type InsertBudget } from '@shared/schema';
import { nanoid } from 'nanoid';

export function useOfflineBudgets() {
  const { isOffline, isOfflineSupported } = useOfflineMode();
  const { refreshPendingCount } = useSync();

  const { data: budgets = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/budgets'],
    queryFn: (isOffline && isOfflineSupported)
      ? async () => {
          const localBudgets = await localDB.getAllBudgets();
          const cachedBudgets = await localDB.getCachedBudgets();
          
          const local = localBudgets.map(b => ({
            id: b._serverId || b._localId as any,
            date: new Date(b.date),
            clientId: b.clientId,
            vehicle: b.vehicle,
            plate: b.plate,
            chassis: b.chassis,
            vehicleDamage: b.vehicleDamage,
            vehicleImage: b.vehicleImage,
            images: b.images,
            totalValue: b.totalValue,
            totalAW: b.totalAW,
            status: b.status,
            createdAt: new Date(b.createdAt),
            _isSynced: b._serverId !== null,
            _localId: b._localId
          }));
          
          const cached = cachedBudgets.map(b => ({
            id: b.id,
            date: new Date(b.date),
            clientId: b.clientId,
            vehicle: b.vehicle,
            plate: b.plate,
            chassis: b.chassis,
            vehicleDamage: b.vehicleDamage,
            vehicleImage: b.vehicleImage,
            images: b.images,
            totalValue: b.totalValue,
            totalAW: b.totalAW,
            status: b.status,
            createdAt: new Date(b.createdAt),
            _isSynced: true
          }));
          
          const serverIds = new Set(local.filter(b => b._isSynced).map(b => b.id));
          const uniqueCached = cached.filter(b => !serverIds.has(b.id));
          
          return [...local, ...uniqueCached];
        }
      : undefined,
    staleTime: (isOffline && isOfflineSupported) ? Infinity : 1000 * 60 * 5,
  });

  const createBudgetMutation = useMutation({
    networkMode: 'always',
    mutationFn: async (data: InsertBudget) => {
      if (isOffline && isOfflineSupported) {
        const now = Date.now();
        
        const newBudget = await localDB.addBudget({
          _serverId: null,
          date: data.date ? new Date(data.date).getTime() : now,
          clientId: data.clientId || null,
          clientLocalId: null,
          vehicle: data.vehicle,
          plate: data.plate || null,
          chassis: data.chassis || null,
          vehicleDamage: data.vehicleDamage || null,
          vehicleImage: data.vehicleImage || null,
          images: data.images || null,
          totalValue: data.totalValue ?? null,
          totalAW: data.totalAW ?? null,
          status: data.status || 'draft',
          createdAt: now
        });

        await refreshPendingCount();
        
        return { 
          id: newBudget._localId as any, 
          ...data, 
          date: new Date(newBudget.date),
          createdAt: new Date(now),
          _isSynced: false
        };
      }

      const res = await apiRequest('/api/budgets', 'POST', data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      
      // Force refetch to immediately show offline-created items
      if (isOffline && isOfflineSupported) {
        await queryClient.refetchQueries({ queryKey: ['/api/budgets'] });
      }
    },
  });

  const updateBudgetMutation = useMutation({
    networkMode: 'always',
    mutationFn: async ({ id, data }: { id: number | string; data: Partial<InsertBudget> }) => {
      if (isOffline && isOfflineSupported) {
        await localDB.updateBudget(id.toString(), {
          date: data.date ? new Date(data.date).getTime() : undefined,
          clientId: data.clientId,
          vehicle: data.vehicle,
          plate: data.plate,
          chassis: data.chassis,
          vehicleDamage: data.vehicleDamage,
          vehicleImage: data.vehicleImage,
          images: data.images,
          totalValue: data.totalValue,
          totalAW: data.totalAW,
          status: data.status
        });

        await refreshPendingCount();
        return { id, ...data };
      }

      const res = await apiRequest(`/api/budgets/${id}`, 'PATCH', data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      
      // Force refetch to immediately show updates
      if (isOffline && isOfflineSupported) {
        await queryClient.refetchQueries({ queryKey: ['/api/budgets'] });
      }
    },
  });

  const deleteBudgetMutation = useMutation({
    networkMode: 'always',
    mutationFn: async (id: number | string) => {
      if (isOffline && isOfflineSupported) {
        await localDB.deleteBudget(id.toString());
        await refreshPendingCount();
        return { id };
      }

      const res = await apiRequest(`/api/budgets/${id}`, 'DELETE');
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      
      // Force refetch to immediately show deletions
      if (isOffline && isOfflineSupported) {
        await queryClient.refetchQueries({ queryKey: ['/api/budgets'] });
      }
    },
  });

  return {
    budgets,
    isLoading,
    createBudget: createBudgetMutation,
    updateBudget: updateBudgetMutation,
    deleteBudget: deleteBudgetMutation,
    isOffline: isOffline && isOfflineSupported,
    isOfflineSupported
  };
}
