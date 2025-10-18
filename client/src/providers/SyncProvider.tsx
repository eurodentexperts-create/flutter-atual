import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { syncQueue } from '../services/sync/SyncQueue';
import { localDB } from '../services/db/LocalDatabase';
import { networkMonitor } from '../services/sync/NetworkMonitor';
import { syncService } from '../services/sync/SyncService';

interface SyncContextType {
  pendingCount: number;
  isSyncing: boolean;
  lastSyncTime: number | null;
  triggerSync: () => Promise<void>;
  refreshPendingCount: () => Promise<void>;
}

const SyncContext = createContext<SyncContextType | null>(null);

export function SyncProvider({ children }: { children: ReactNode }) {
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null);

  const updatePendingCount = useCallback(async () => {
    try {
      const count = await syncQueue.getPendingCount();
      setPendingCount(count);
    } catch (error) {
      console.error('[SyncProvider] Error updating pending count:', error);
    }
  }, []);

  const initializeDatabase = useCallback(async () => {
    try {
      await localDB.initialize();
      await updatePendingCount();
      
      const lastSync = await localDB.getMetadata('last_sync');
      if (lastSync) {
        setLastSyncTime(parseInt(lastSync));
      }

      syncService.init();
      
      syncService.addListener(() => {
        updatePendingCount();
      });
    } catch (error) {
      console.error('[SyncProvider] Error initializing database:', error);
      console.error('[SyncProvider] Error details:', JSON.stringify(error));
    }
  }, [updatePendingCount]);

  useEffect(() => {
    initializeDatabase();
    networkMonitor.initialize().catch(console.error);
  }, [initializeDatabase]);

  useEffect(() => {
    const interval = setInterval(updatePendingCount, 5000);
    return () => clearInterval(interval);
  }, [updatePendingCount]);

  const triggerSync = useCallback(async () => {
    if (isSyncing || !networkMonitor.isOnline()) {
      console.log('[SyncProvider] Cannot sync:', isSyncing ? 'already syncing' : 'offline');
      return;
    }

    setIsSyncing(true);
    try {
      console.log('[SyncProvider] Manual sync triggered');
      await syncService.runCycle();
      await updatePendingCount();
      setLastSyncTime(Date.now());
      await localDB.setMetadata('last_sync', Date.now().toString());
    } catch (error) {
      console.error('[SyncProvider] Sync error:', error);
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, updatePendingCount]);

  return (
    <SyncContext.Provider
      value={{
        pendingCount,
        isSyncing,
        lastSyncTime,
        triggerSync,
        refreshPendingCount: updatePendingCount
      }}
    >
      {children}
    </SyncContext.Provider>
  );
}

export function useSync() {
  const context = useContext(SyncContext);
  if (!context) {
    throw new Error('useSync must be used within SyncProvider');
  }
  return context;
}
