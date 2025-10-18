import { Network } from '@capacitor/network';
import { Capacitor } from '@capacitor/core';

type NetworkStatus = 'online' | 'offline';
type NetworkListener = (status: NetworkStatus) => void;

export class NetworkMonitor {
  private listeners: Set<NetworkListener> = new Set();
  private currentStatus: NetworkStatus = 'online';
  private isMonitoring = false;

  async initialize(): Promise<void> {
    if (this.isMonitoring) return;

    const platform = Capacitor.getPlatform();
    
    if (platform === 'web') {
      this.initializeWebMonitoring();
    } else {
      await this.initializeNativeMonitoring();
    }

    this.isMonitoring = true;
    console.log('[NetworkMonitor] Initialized');
  }

  private initializeWebMonitoring(): void {
    this.currentStatus = navigator.onLine ? 'online' : 'offline';

    window.addEventListener('online', () => {
      this.updateStatus('online');
    });

    window.addEventListener('offline', () => {
      this.updateStatus('offline');
    });
  }

  private async initializeNativeMonitoring(): Promise<void> {
    const status = await Network.getStatus();
    this.currentStatus = status.connected ? 'online' : 'offline';

    Network.addListener('networkStatusChange', (status) => {
      this.updateStatus(status.connected ? 'online' : 'offline');
    });
  }

  private updateStatus(newStatus: NetworkStatus): void {
    if (this.currentStatus !== newStatus) {
      console.log(`[NetworkMonitor] Status changed: ${this.currentStatus} → ${newStatus}`);
      this.currentStatus = newStatus;
      this.notifyListeners(newStatus);
    }
  }

  private notifyListeners(status: NetworkStatus): void {
    this.listeners.forEach(listener => {
      try {
        listener(status);
      } catch (error) {
        console.error('[NetworkMonitor] Error in listener:', error);
      }
    });
  }

  addListener(listener: NetworkListener): () => void {
    this.listeners.add(listener);
    listener(this.currentStatus);

    return () => {
      this.listeners.delete(listener);
    };
  }

  isOnline(): boolean {
    return this.currentStatus === 'online';
  }

  isOffline(): boolean {
    return this.currentStatus === 'offline';
  }

  getStatus(): NetworkStatus {
    return this.currentStatus;
  }

  async checkConnection(): Promise<boolean> {
    const platform = Capacitor.getPlatform();
    
    if (platform === 'web') {
      return navigator.onLine;
    } else {
      const status = await Network.getStatus();
      return status.connected;
    }
  }
}

export const networkMonitor = new NetworkMonitor();
