import { useState, useEffect } from 'react';
import { networkMonitor } from '../services/sync/NetworkMonitor';
import { Capacitor } from '@capacitor/core';

export function useOfflineMode() {
  const [isOffline, setIsOffline] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const platform = Capacitor.getPlatform();
  
  // Offline só é suportado em mobile (Android/iOS)
  const isOfflineSupported = platform === 'android' || platform === 'ios';
  console.log('[useOfflineMode] Platform:', platform, 'isOfflineSupported:', isOfflineSupported);

  useEffect(() => {
    if (!isOfflineSupported) {
      // No web, sempre considerar online
      setIsOffline(false);
      setIsOnline(true);
      return;
    }

    networkMonitor.initialize().catch(console.error);

    const unsubscribe = networkMonitor.addListener((status) => {
      console.log('[useOfflineMode] Network status changed:', status);
      setIsOffline(status === 'offline');
      setIsOnline(status === 'online');
    });

    return unsubscribe;
  }, [isOfflineSupported]);

  return {
    isOffline: isOfflineSupported ? isOffline : false,
    isOnline: isOfflineSupported ? isOnline : true,
    networkStatus: (isOfflineSupported && isOffline) ? 'offline' : 'online',
    isOfflineSupported
  };
}
