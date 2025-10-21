/**
 * LogCollector - Captura console.log/error/warn em memória para debug
 * Permite visualizar e exportar logs diretamente do app mobile
 */

export interface LogEntry {
  timestamp: number;
  level: 'log' | 'warn' | 'error';
  message: string;
  args: any[];
}

class LogCollector {
  private logs: LogEntry[] = [];
  private maxLogs = 1000; // Manter últimos 1000 logs
  private originalConsole = {
    log: console.log,
    warn: console.warn,
    error: console.error,
  };

  private isInitialized = false;

  initialize() {
    if (this.isInitialized) return;

    // Interceptar console.log
    console.log = (...args: any[]) => {
      this.addLog('log', args);
      this.originalConsole.log.apply(console, args);
    };

    // Interceptar console.warn
    console.warn = (...args: any[]) => {
      this.addLog('warn', args);
      this.originalConsole.warn.apply(console, args);
    };

    // Interceptar console.error
    console.error = (...args: any[]) => {
      this.addLog('error', args);
      this.originalConsole.error.apply(console, args);
    };

    this.isInitialized = true;
    this.originalConsole.log('[LogCollector] Initialized - capturing logs');
  }

  private addLog(level: 'log' | 'warn' | 'error', args: any[]) {
    // Converter args para string
    const message = args
      .map(arg => {
        if (typeof arg === 'string') return arg;
        if (arg === null) return 'null';
        if (arg === undefined) return 'undefined';
        try {
          return JSON.stringify(arg);
        } catch {
          return String(arg);
        }
      })
      .join(' ');

    const entry: LogEntry = {
      timestamp: Date.now(),
      level,
      message,
      args: args.map(arg => {
        // Preservar objetos simples, mas evitar circular references
        if (typeof arg === 'object' && arg !== null) {
          try {
            return JSON.parse(JSON.stringify(arg));
          } catch {
            return String(arg);
          }
        }
        return arg;
      }),
    };

    this.logs.push(entry);

    // Limitar tamanho do array
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  getLogsAsText(): string {
    return this.logs
      .map(entry => {
        const time = new Date(entry.timestamp).toISOString();
        const level = entry.level.toUpperCase().padEnd(5);
        return `[${time}] ${level} ${entry.message}`;
      })
      .join('\n');
  }

  getFilteredLogs(filter?: {
    level?: 'log' | 'warn' | 'error';
    search?: string;
    since?: number;
  }): LogEntry[] {
    let filtered = this.logs;

    if (filter?.level) {
      filtered = filtered.filter(log => log.level === filter.level);
    }

    if (filter?.search) {
      const searchLower = filter.search.toLowerCase();
      filtered = filtered.filter(log =>
        log.message.toLowerCase().includes(searchLower)
      );
    }

    if (filter?.since !== undefined) {
      filtered = filtered.filter(log => log.timestamp >= filter.since!);
    }

    return filtered;
  }

  clear() {
    this.logs = [];
    this.originalConsole.log('[LogCollector] Logs cleared');
  }

  getStats() {
    const total = this.logs.length;
    const errors = this.logs.filter(l => l.level === 'error').length;
    const warnings = this.logs.filter(l => l.level === 'warn').length;
    const logs = this.logs.filter(l => l.level === 'log').length;

    return { total, errors, warnings, logs };
  }
}

export const logCollector = new LogCollector();
