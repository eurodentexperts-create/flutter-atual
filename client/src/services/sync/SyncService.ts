import { localDB } from '../db/LocalDatabase';
import { networkMonitor } from './NetworkMonitor';
import { conflictResolver } from './ConflictResolver';
import { EntityType, SyncQueueItem, ClientLocal, ServiceOrderLocal, BudgetLocal } from '../db/schema-local';

const API_BASE_URL = '/api';
const MAX_RETRIES = 5;
const BACKOFF_BASE_MS = 1000;

interface SyncResult {
  success: boolean;
  serverId?: number;
  error?: string;
}

interface BatchSyncResponse {
  created: Record<string, number>;
  updated: Record<string, number>;
  deleted: string[];
  errors: Array<{ localId: string; error: string }>;
}

export class SyncService {
  private static instance: SyncService;
  private isProcessing: boolean = false;
  private pendingRetry: boolean = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private listeners: Set<() => void> = new Set();
  private initialized: boolean = false;

  private constructor() {}

  static getInstance(): SyncService {
    if (!SyncService.instance) {
      SyncService.instance = new SyncService();
    }
    return SyncService.instance;
  }

  init(): void {
    if (this.initialized) {
      console.log('[SyncService] Already initialized');
      return;
    }

    networkMonitor.addListener((status) => {
      console.log(`[SyncService] Network status changed: ${status}`);
      if (status === 'online') {
        if (this.retryTimer) {
          console.log('[SyncService] Device back online with pending timer - clearing and executing');
          clearTimeout(this.retryTimer);
          this.retryTimer = null;
        }
        
        console.log('[SyncService] Auto-sync triggered by network reconnection');
        this.runCycle().catch(console.error);
      }
    });

    this.initialized = true;
    console.log('[SyncService] Initialized successfully');

    if (networkMonitor.isOnline()) {
      this.downloadRemoteData().catch(console.error);
    }
  }

  async runCycle(): Promise<void> {
    if (this.isProcessing) {
      console.log('[SyncService] Sync already in progress - marking retry as pending');
      this.pendingRetry = true;
      return;
    }

    if (!networkMonitor.isOnline()) {
      console.log('[SyncService] Device offline, skipping sync');
      return;
    }

    this.isProcessing = true;
    this.pendingRetry = false;
    console.log('[SyncService] Starting sync cycle');

    try {
      await this.processQueue();
      
      if (networkMonitor.isOnline()) {
        await this.downloadRemoteData();
      }
      
      console.log('[SyncService] Sync cycle completed successfully');
      this.notifyListeners();
    } catch (error) {
      console.error('[SyncService] Sync cycle error:', error);
    } finally {
      this.isProcessing = false;
      
      if (this.pendingRetry) {
        console.log('[SyncService] Executing pending retry after previous cycle finished');
        this.pendingRetry = false;
        setTimeout(() => {
          this.runCycle().catch(console.error);
        }, 1000);
      }
    }
  }

  private async processQueue(): Promise<void> {
    const queueItems = await localDB.getSyncQueue();
    
    if (queueItems.length === 0) {
      console.log('[SyncService] Queue is empty');
      return;
    }

    console.log(`[SyncService] Processing ${queueItems.length} queue items`);

    const clientItems = queueItems.filter(item => item.entityType === 'client');
    const serviceOrderItems = queueItems.filter(item => item.entityType === 'service_order');
    const budgetItems = queueItems.filter(item => item.entityType === 'budget');

    await this.processBatch('client', clientItems);
    await this.processBatch('service_order', serviceOrderItems);
    await this.processBatch('budget', budgetItems);
  }

  private async processBatch(entityType: EntityType, items: SyncQueueItem[]): Promise<void> {
    if (items.length === 0) return;

    console.log(`[SyncService] Processing batch of ${items.length} ${entityType} items`);

    for (const item of items) {
      if (item.attempts >= MAX_RETRIES) {
        console.warn(`[SyncService] Max retries reached for ${item.entityType} ${item.entityLocalId}`);
        await localDB.updateSyncQueueAttempts(item.id, 'Max retries exceeded');
        continue;
      }

      try {
        await this.processQueueItem(item);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(`[SyncService] Error processing ${item.entityType} ${item.entityLocalId}:`, errorMessage);
        
        await localDB.updateSyncQueueAttempts(item.id, errorMessage);
        await localDB.incrementSyncAttempts(
          item.entityLocalId,
          this.getTableName(item.entityType),
          errorMessage
        );

        const backoffDelay = BACKOFF_BASE_MS * Math.pow(2, item.attempts);
        this.scheduleRetry(backoffDelay);
      }
    }
  }

  private scheduleRetry(delay: number): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
    }
    
    console.log(`[SyncService] Scheduling retry in ${delay}ms`);
    this.retryTimer = setTimeout(() => {
      if (!networkMonitor.isOnline()) {
        console.log('[SyncService] Device offline - deferring retry');
        return;
      }
      
      console.log('[SyncService] Auto-retry triggered');
      this.retryTimer = null;
      this.runCycle().catch(console.error);
    }, delay);
  }

  private async processQueueItem(item: SyncQueueItem): Promise<void> {
    const payload = JSON.parse(item.payload);
    
    console.log(`[SyncService] Processing ${item.operation} ${item.entityType} ${item.entityLocalId}`);

    if (payload.clientLocalId && !payload.clientId) {
      const resolvedClientId = await localDB.resolveClientLocalId(payload.clientLocalId);
      if (resolvedClientId) {
        payload.clientId = resolvedClientId;
        console.log(`[SyncService] Resolved clientLocalId ${payload.clientLocalId} to ${resolvedClientId}`);
      } else {
        console.warn(`[SyncService] Could not resolve clientLocalId ${payload.clientLocalId}, skipping`);
        return;
      }
    }

    let result: SyncResult;

    switch (item.operation) {
      case 'create':
        result = await this.syncCreate(item.entityType, payload);
        break;
      case 'update':
        result = await this.syncUpdate(item.entityType, payload);
        break;
      case 'delete':
        result = await this.syncDelete(item.entityType, payload);
        break;
      default:
        throw new Error(`Unknown operation: ${item.operation}`);
    }

    if (result.success) {
      const tableName = this.getTableName(item.entityType);
      
      await localDB.updateSyncStatus(
        item.entityLocalId,
        tableName,
        'synced',
        result.serverId
      );
      
      await localDB.removFromSyncQueue(item.id);

      if (result.serverId && item.operation === 'create') {
        await this.uploadImages(item.entityLocalId, item.entityType, result.serverId);
      }
      
      console.log(`[SyncService] Successfully synced ${item.entityType} ${item.entityLocalId}`);
    } else {
      throw new Error(result.error || 'Sync failed');
    }
  }

  private async syncCreate(entityType: EntityType, payload: any): Promise<SyncResult> {
    const endpoint = this.getEndpoint(entityType);
    const data = this.preparePayload(payload);
    
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const error = await response.text();
        return { success: false, error: `HTTP ${response.status}: ${error}` };
      }

      const result = await response.json();
      return { success: true, serverId: result.id };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Network error' 
      };
    }
  }

  private async syncUpdate(entityType: EntityType, payload: any): Promise<SyncResult> {
    if (!payload._serverId) {
      return { success: false, error: 'No serverId for update' };
    }

    const endpoint = `${this.getEndpoint(entityType)}/${payload._serverId}`;
    const data = this.preparePayload(payload);
    
    try {
      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        if (response.status === 404) {
          console.log('[SyncService] Resource not found on server, converting to create');
          return await this.syncCreate(entityType, payload);
        }
        
        const error = await response.text();
        return { success: false, error: `HTTP ${response.status}: ${error}` };
      }

      const result = await response.json();
      return { success: true, serverId: result.id };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Network error' 
      };
    }
  }

  private async syncDelete(entityType: EntityType, payload: any): Promise<SyncResult> {
    if (!payload._serverId) {
      console.log('[SyncService] No serverId for delete, removing from local DB');
      return { success: true };
    }

    const endpoint = `${this.getEndpoint(entityType)}/${payload._serverId}`;
    
    try {
      const response = await fetch(endpoint, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (!response.ok && response.status !== 404) {
        const error = await response.text();
        return { success: false, error: `HTTP ${response.status}: ${error}` };
      }

      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Network error' 
      };
    }
  }

  private async uploadImages(
    entityLocalId: string,
    entityType: EntityType,
    serverId: number
  ): Promise<void> {
    const images = await localDB.getLocalImages(entityType, entityLocalId);
    const unuploadedImages = images.filter(img => !img.uploaded);

    if (unuploadedImages.length === 0) {
      console.log(`[SyncService] No images to upload for ${entityType} ${entityLocalId}`);
      return;
    }

    console.log(`[SyncService] Uploading ${unuploadedImages.length} images for ${entityType} ${entityLocalId}`);

    for (const image of unuploadedImages) {
      try {
        const formData = new FormData();
        
        const blob = await fetch(image.base64Data).then(r => r.blob());
        formData.append('image', blob, `${entityType}_${serverId}_${image.id}.jpg`);
        formData.append('folder', `gsa_${entityType}s`);

        const response = await fetch(`${API_BASE_URL}/upload-image`, {
          method: 'POST',
          credentials: 'include',
          body: formData
        });

        if (response.ok) {
          const { url } = await response.json();
          await localDB.updateLocalImage(image.id, url);
          console.log(`[SyncService] Image uploaded successfully: ${url}`);
        } else {
          console.error(`[SyncService] Image upload failed: ${response.status}`);
        }
      } catch (error) {
        console.error('[SyncService] Error uploading image:', error);
      }
    }
  }

  private async downloadRemoteData(): Promise<void> {
    if (!networkMonitor.isOnline()) return;
    
    console.log('[SyncService] Downloading remote data...');
    
    try {
      // Download usuários com credenciais
      const usersRes = await fetch('/api/users', {
        credentials: 'include'  // IMPORTANTE: incluir cookies de sessão
      });
      if (usersRes.ok) {
        const users = await usersRes.json();
        await localDB.cacheUsers(users);
        console.log(`[SyncService] Cached ${users.length} users`);
      } else {
        console.warn(`[SyncService] Failed to fetch users: ${usersRes.status}`);
      }
      
      // Download orçamentos com credenciais
      const budgetsRes = await fetch('/api/budgets', {
        credentials: 'include'
      });
      if (budgetsRes.ok) {
        const budgets = await budgetsRes.json();
        await localDB.cacheBudgets(budgets);
        console.log(`[SyncService] Cached ${budgets.length} budgets`);
      } else {
        console.warn(`[SyncService] Failed to fetch budgets: ${budgetsRes.status}`);
      }
      
      // Download ordens de serviço com credenciais
      const ordersRes = await fetch('/api/service-orders', {
        credentials: 'include'
      });
      if (ordersRes.ok) {
        const orders = await ordersRes.json();
        await localDB.cacheServiceOrders(orders);
        console.log(`[SyncService] Cached ${orders.length} service orders`);
      } else {
        console.warn(`[SyncService] Failed to fetch service orders: ${ordersRes.status}`);
      }
      
      console.log('[SyncService] Remote data download completed');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : '';
      console.error('[SyncService] Error downloading remote data:', errorMsg);
      if (errorStack) {
        console.error('[SyncService] Stack trace:', errorStack);
      }
      console.error('[SyncService] Full error object:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
    }
  }

  private preparePayload(payload: any): any {
    const cleaned = { ...payload };
    
    delete cleaned._localId;
    delete cleaned._serverId;
    delete cleaned._syncStatus;
    delete cleaned._lastModified;
    delete cleaned._operation;
    delete cleaned._syncAttempts;
    delete cleaned._errorMessage;
    delete cleaned.clientLocalId;

    return cleaned;
  }

  private getEndpoint(entityType: EntityType): string {
    switch (entityType) {
      case 'client':
        return `${API_BASE_URL}/clients`;
      case 'service_order':
        return `${API_BASE_URL}/service-orders`;
      case 'budget':
        return `${API_BASE_URL}/budgets`;
      default:
        throw new Error(`Unknown entity type: ${entityType}`);
    }
  }

  private getTableName(entityType: EntityType): string {
    switch (entityType) {
      case 'client':
        return 'clients_local';
      case 'service_order':
        return 'service_orders_local';
      case 'budget':
        return 'budgets_local';
      default:
        throw new Error(`Unknown entity type: ${entityType}`);
    }
  }

  addListener(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener();
      } catch (error) {
        console.error('[SyncService] Error in listener:', error);
      }
    });
  }
}

export const syncService = SyncService.getInstance();
