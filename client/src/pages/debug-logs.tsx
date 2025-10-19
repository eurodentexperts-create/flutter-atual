import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Info, AlertTriangle, Share2, Trash2, RefreshCw } from 'lucide-react';
import { logCollector, type LogEntry } from '@/services/LogCollector';
import { useToast } from '@/hooks/use-toast';

export default function DebugLogsPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filter, setFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | 'log' | 'warn' | 'error'>('all');
  const [autoRefresh, setAutoRefresh] = useState(true);

  const refreshLogs = () => {
    const filteredLogs = logCollector.getFilteredLogs(
      levelFilter !== 'all' 
        ? { level: levelFilter, search: filter } 
        : { search: filter }
    );
    setLogs(filteredLogs);
  };

  useEffect(() => {
    refreshLogs();
  }, [filter, levelFilter]);

  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(() => {
      refreshLogs();
    }, 1000);

    return () => clearInterval(interval);
  }, [autoRefresh, filter, levelFilter]);

  const handleShare = async () => {
    const logsText = logCollector.getLogsAsText();
    const stats = logCollector.getStats();
    
    const shareText = `GSA Debug Logs
Total: ${stats.total} | Errors: ${stats.errors} | Warnings: ${stats.warnings}
Generated: ${new Date().toISOString()}

${logsText}`;

    if (Capacitor.getPlatform() !== 'web' && await Share.canShare()) {
      try {
        await Share.share({
          title: 'GSA Debug Logs',
          text: shareText,
          dialogTitle: 'Compartilhar Logs',
        });
      } catch (error) {
        console.error('Share failed:', error);
        copyToClipboard(shareText);
      }
    } else {
      copyToClipboard(shareText);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: 'Logs copiados!',
        description: 'Cole em um arquivo .txt e compartilhe',
      });
    }).catch(() => {
      // Fallback: criar textarea temporário
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      
      toast({
        title: 'Logs copiados!',
        description: 'Cole em um arquivo .txt e compartilhe',
      });
    });
  };

  const handleClear = () => {
    logCollector.clear();
    refreshLogs();
    toast({
      title: 'Logs limpos',
      description: 'Todos os logs foram removidos',
    });
  };

  const stats = logCollector.getStats();

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'warn':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default:
        return <Info className="h-4 w-4 text-blue-500" />;
    }
  };

  const getLevelColor = (level: string): "default" | "destructive" | "secondary" | "outline" | null | undefined => {
    switch (level) {
      case 'error':
        return 'destructive';
      case 'warn':
        return 'secondary'; // Badge não tem variant "warning", usar secondary
      default:
        return 'secondary';
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-6xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>🐛 Debug Logs</span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAutoRefresh(!autoRefresh)}
              >
                <RefreshCw className={`h-4 w-4 mr-1 ${autoRefresh ? 'animate-spin' : ''}`} />
                {autoRefresh ? 'Auto' : 'Manual'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleShare}
              >
                <Share2 className="h-4 w-4 mr-1" />
                Compartilhar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClear}
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Limpar
              </Button>
            </div>
          </CardTitle>
          <CardDescription>
            Logs capturados do console para debug. Use "Compartilhar" para exportar.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-4 gap-2">
            <Badge variant="secondary" className="justify-center py-2">
              Total: {stats.total}
            </Badge>
            <Badge variant="secondary" className="justify-center py-2">
              Logs: {stats.logs}
            </Badge>
            <Badge variant="outline" className="justify-center py-2 border-yellow-500 text-yellow-600">
              Avisos: {stats.warnings}
            </Badge>
            <Badge variant="destructive" className="justify-center py-2">
              Erros: {stats.errors}
            </Badge>
          </div>

          {/* Filters */}
          <div className="flex gap-2">
            <Input
              placeholder="Buscar nos logs..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="flex-1"
            />
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as any)}
              className="px-3 py-2 border border-input rounded-md bg-background"
            >
              <option value="all">Todos</option>
              <option value="log">Logs</option>
              <option value="warn">Avisos</option>
              <option value="error">Erros</option>
            </select>
          </div>

          {/* Logs List */}
          <div className="border rounded-lg h-[500px] overflow-y-auto bg-slate-950 text-slate-50 p-3 font-mono text-xs">
            {logs.length === 0 ? (
              <div className="text-center text-slate-400 py-8">
                Nenhum log capturado ainda
              </div>
            ) : (
              <div className="space-y-1">
                {logs.map((log, index) => (
                  <div
                    key={index}
                    className={`flex gap-2 py-1 px-2 rounded hover:bg-slate-900 ${
                      log.level === 'error'
                        ? 'bg-red-950/30'
                        : log.level === 'warn'
                        ? 'bg-yellow-950/30'
                        : ''
                    }`}
                  >
                    <span className="text-slate-500 shrink-0">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                    <span className="shrink-0">
                      {getLevelIcon(log.level)}
                    </span>
                    <span
                      className={`break-all ${
                        log.level === 'error'
                          ? 'text-red-400'
                          : log.level === 'warn'
                          ? 'text-yellow-400'
                          : 'text-slate-300'
                      }`}
                    >
                      {log.message}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="text-xs text-muted-foreground text-center">
            💡 Dica: Use os filtros para focar em erros ou avisos específicos
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
