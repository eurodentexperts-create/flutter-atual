import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { type Client, type InsertClient } from '@shared/schema';

export function useOfflineClients() {
  const { data: clients = [], isLoading } = useQuery<Client[]>({
    queryKey: ['/api/clients'],
    staleTime: 1000 * 60 * 5,
  });

  const createClientMutation = useMutation({
    mutationFn: async (data: InsertClient) => {
      const res = await apiRequest('/api/clients', 'POST', data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/clients'] });
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number | string; data: Partial<InsertClient> }) => {
      const res = await apiRequest(`/api/clients/${id}`, 'PATCH', data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/clients'] });
    },
  });

  const deleteClientMutation = useMutation({
    mutationFn: async (id: number | string) => {
      const res = await apiRequest(`/api/clients/${id}`, 'DELETE');
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/clients'] });
    },
  });

  return {
    clients,
    isLoading,
    createClient: createClientMutation,
    updateClient: updateClientMutation,
    deleteClient: deleteClientMutation,
    isOffline: false,
    isOfflineSupported: false
  };
}
