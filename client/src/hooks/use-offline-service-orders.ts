import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { type ServiceOrder, type InsertServiceOrder } from '@shared/schema';

export function useOfflineServiceOrders() {
  const { data: serviceOrders = [], isLoading } = useQuery<ServiceOrder[]>({
    queryKey: ['/api/service-orders'],
    staleTime: 1000 * 60 * 5,
  });

  const createServiceOrderMutation = useMutation({
    mutationFn: async (data: InsertServiceOrder) => {
      const res = await apiRequest('/api/service-orders', 'POST', data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/dashboard-stats'] });
    },
  });

  const updateServiceOrderMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number | string; data: Partial<InsertServiceOrder> }) => {
      const res = await apiRequest(`/api/service-orders/${id}`, 'PATCH', data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/dashboard-stats'] });
    },
  });

  const deleteServiceOrderMutation = useMutation({
    mutationFn: async (id: number | string) => {
      const res = await apiRequest(`/api/service-orders/${id}`, 'DELETE');
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/service-orders'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/dashboard-stats'] });
    },
  });

  return {
    serviceOrders,
    isLoading,
    createServiceOrder: createServiceOrderMutation,
    updateServiceOrder: updateServiceOrderMutation,
    deleteServiceOrder: deleteServiceOrderMutation,
    isOffline: false,
    isOfflineSupported: false
  };
}
