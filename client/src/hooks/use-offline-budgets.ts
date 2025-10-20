import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { type Budget, type InsertBudget } from '@shared/schema';

export function useOfflineBudgets() {
  const { data: budgets = [], isLoading } = useQuery<Budget[]>({
    queryKey: ['/api/budgets'],
    staleTime: 1000 * 60 * 5,
  });

  const createBudgetMutation = useMutation({
    mutationFn: async (data: InsertBudget) => {
      const res = await apiRequest('/api/budgets', 'POST', data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
    },
  });

  const updateBudgetMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number | string; data: Partial<InsertBudget> }) => {
      const res = await apiRequest(`/api/budgets/${id}`, 'PATCH', data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
    },
  });

  const deleteBudgetMutation = useMutation({
    mutationFn: async (id: number | string) => {
      const res = await apiRequest(`/api/budgets/${id}`, 'DELETE');
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
    },
  });

  return {
    budgets,
    isLoading,
    createBudget: createBudgetMutation,
    updateBudget: updateBudgetMutation,
    deleteBudget: deleteBudgetMutation,
    isOffline: false,
    isOfflineSupported: false
  };
}
