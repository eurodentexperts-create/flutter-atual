import { useState, useEffect } from 'react';
import { networkMonitor } from '../services/sync/NetworkMonitor';

export function useOfflineMode() {
  const [isOffline, setIsOffline] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    networkMonitor.initialize().catch(console.error);

    const unsubscribe = networkMonitor.addListener((status) => {
      setIsOffline(status === 'offline');
      setIsOnline(status === 'online');
    });

    return unsubscribe;
  }, []);

  return {
    isOffline,
    isOnline,
    networkStatus: isOffline ? 'offline' : 'online'
  };
}
