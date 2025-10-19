import { Cloud, CloudOff, RefreshCw, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useOfflineMode } from '@/hooks/use-offline-mode';
import { useSync } from '@/hooks/use-sync';

export function SyncStatusBadge() {
  const { isOffline } = useOfflineMode();
  const { pendingCount, isSyncing, dbInitError } = useSync();

  // Show database initialization error first (highest priority)
  if (dbInitError) {
    return (
      <Badge variant="destructive" className="flex items-center gap-1" data-testid="badge-db-error">
        <AlertTriangle className="h-3 w-3" />
        <span>Modo offline indisponível</span>
      </Badge>
    );
  }

  if (isSyncing) {
    return (
      <Badge variant="outline" className="flex items-center gap-1" data-testid="badge-syncing">
        <RefreshCw className="h-3 w-3 animate-spin" />
        <span>Sincronizando...</span>
      </Badge>
    );
  }

  if (isOffline) {
    return (
      <Badge variant="destructive" className="flex items-center gap-1" data-testid="badge-offline">
        <CloudOff className="h-3 w-3" />
        <span>Offline</span>
        {pendingCount > 0 && <span className="ml-1">({pendingCount})</span>}
      </Badge>
    );
  }

  if (pendingCount > 0) {
    return (
      <Badge variant="secondary" className="flex items-center gap-1" data-testid="badge-pending">
        <AlertTriangle className="h-3 w-3" />
        <span>{pendingCount} pendente{pendingCount !== 1 ? 's' : ''}</span>
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="flex items-center gap-1" data-testid="badge-synced">
      <Cloud className="h-3 w-3" />
      <span>Sincronizado</span>
    </Badge>
  );
}
