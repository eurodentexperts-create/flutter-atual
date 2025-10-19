import { useQuery, useMutation } from '@tanstack/react-query';
import { useOfflineMode } from './use-offline-mode';
import { useSync } from './use-sync';
import { localDB } from '../services/db/LocalDatabase';
import { syncQueue } from '../services/sync/SyncQueue';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { type Client, type InsertClient } from '@shared/schema';
import { nanoid } from 'nanoid';

export function useOfflineClients() {
  const { isOffline, isOfflineSupported } = useOfflineMode();
  const { refreshPendingCount } = useSync();

  const { data: clients = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/clients'],
    queryFn: (isOffline && isOfflineSupported)
      ? async () => {
          const localClients = await localDB.getAllClients();
          return localClients.map(c => ({
            id: c._serverId || c._localId as any,
            name: c.name,
            location: c.location,
            createdAt: new Date(c.createdAt),
            _isSynced: c._serverId !== null
          }));
        }
      : undefined,
    staleTime: (isOffline && isOfflineSupported) ? Infinity : 1000 * 60 * 5,
  });

  const createClientMutation = useMutation({
    networkMode: 'always',
    mutationFn: async (data: InsertClient) => {
      if (isOffline && isOfflineSupported) {
        const now = Date.now();
        
        const newClient = await localDB.addClient({
          _serverId: null,
          name: data.name,
          location: data.location,
          createdAt: now
        });

        await refreshPendingCount();
        return { id: newClient._localId as any, ...data, createdAt: new Date(now) };
      }

      const res = await apiRequest('/api/clients', 'POST', data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/clients'] });
      
      // Force refetch to immediately show offline-created items
      if (isOffline && isOfflineSupported) {
        await queryClient.refetchQueries({ queryKey: ['/api/clients'] });
      }
    },
  });

  const updateClientMutation = useMutation({
    networkMode: 'always',
    mutationFn: async ({ id, data }: { id: number | string; data: Partial<InsertClient> }) => {
      if (isOffline && isOfflineSupported) {
        await localDB.updateClient(id.toString(), {
          name: data.name,
          location: data.location
        });

        await refreshPendingCount();
        return { id, ...data };
      }

      const res = await apiRequest(`/api/clients/${id}`, 'PATCH', data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/clients'] });
      
      // Force refetch to immediately show updates
      if (isOffline && isOfflineSupported) {
        await queryClient.refetchQueries({ queryKey: ['/api/clients'] });
      }
    },
  });

  const deleteClientMutation = useMutation({
    networkMode: 'always',
    mutationFn: async (id: number | string) => {
      if (isOffline && isOfflineSupported) {
        await localDB.deleteClient(id.toString());
        await refreshPendingCount();
        return { id };
      }

      const res = await apiRequest(`/api/clients/${id}`, 'DELETE');
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/clients'] });
      
      // Force refetch to immediately show deletions
      if (isOffline && isOfflineSupported) {
        await queryClient.refetchQueries({ queryKey: ['/api/clients'] });
      }
    },
  });

  return {
    clients,
    isLoading,
    createClient: createClientMutation,
    updateClient: updateClientMutation,
    deleteClient: deleteClientMutation,
    isOffline: isOffline && isOfflineSupported,
    isOfflineSupported
  };
}
