import { useQuery } from '@tanstack/react-query';
import { useOfflineMode } from './use-offline-mode';
import { localDB } from '../services/db/LocalDatabase';

export function useOfflineUsers() {
  const { isOffline } = useOfflineMode();

  const { data: users = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/users'],
    queryFn: isOffline 
      ? async () => {
          return await localDB.getCachedUsers();
        }
      : undefined,
    staleTime: isOffline ? Infinity : 1000 * 60 * 5,
  });

  return {
    users,
    isLoading,
    isOffline
  };
}
