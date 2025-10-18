import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useOfflineMode } from '@/hooks/use-offline-mode';
import { useSync } from '@/hooks/use-sync';
import { useToast } from '@/hooks/use-toast';

export function SyncButton() {
  const { isOffline } = useOfflineMode();
  const { pendingCount, isSyncing, triggerSync } = useSync();
  const { toast } = useToast();

  const handleSync = async () => {
    if (isOffline) {
      toast({
        title: 'Sem conexão',
        description: 'Não é possível sincronizar offline. Conecte-se à internet e tente novamente.',
        variant: 'destructive'
      });
      return;
    }

    if (pendingCount === 0) {
      toast({
        title: 'Tudo sincronizado',
        description: 'Não há alterações pendentes para sincronizar.',
      });
      return;
    }

    await triggerSync();
    
    toast({
      title: 'Sincronização iniciada',
      description: `${pendingCount} item${pendingCount !== 1 ? 'ns' : ''} sendo sincronizado${pendingCount !== 1 ? 's' : ''}.`,
    });
  };

  return (
    <Button
      onClick={handleSync}
      disabled={isSyncing || isOffline}
      variant="outline"
      size="sm"
      className="flex items-center gap-2"
      data-testid="button-sync"
    >
      <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
      <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar'}</span>
      {pendingCount > 0 && !isSyncing && (
        <span className="ml-1 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
          {pendingCount}
        </span>
      )}
    </Button>
  );
}
