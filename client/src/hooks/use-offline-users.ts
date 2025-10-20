import { useQuery } from '@tanstack/react-query';

export function useOfflineUsers() {
  const { data: users = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/users'],
    staleTime: 1000 * 60 * 5,
  });

  return {
    users,
    isLoading,
    isOffline: false
  };
}
