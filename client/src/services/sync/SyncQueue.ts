import { localDB } from '../db/LocalDatabase';
import { SyncQueueItem, EntityType, OperationType } from '../db/schema-local';

export class SyncQueue {
  async enqueue(
    entityType: EntityType,
    entityLocalId: string,
    operation: OperationType,
    payload: any,
    priority: number = 2
  ): Promise<void> {
    await localDB.addToSyncQueue(entityType, entityLocalId, operation, payload, priority);
    console.log(`[SyncQueue] Enqueued: ${entityType} ${operation} ${entityLocalId}`);
  }

  async dequeue(limit: number = 10): Promise<SyncQueueItem[]> {
    const items = await localDB.getSyncQueue();
    return items.slice(0, limit);
  }

  async remove(id: number): Promise<void> {
    await localDB.removFromSyncQueue(id);
    console.log(`[SyncQueue] Removed item ${id} from queue`);
  }

  async getPendingCount(): Promise<number> {
    return await localDB.getPendingCount();
  }

  async clear(): Promise<void> {
    const items = await localDB.getSyncQueue();
    for (const item of items) {
      await this.remove(item.id);
    }
    console.log('[SyncQueue] Queue cleared');
  }
}

export const syncQueue = new SyncQueue();
