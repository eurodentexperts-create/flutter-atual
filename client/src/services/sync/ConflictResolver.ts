import { localDB } from '../db/LocalDatabase';
import { EntityType } from '../db/schema-local';

export type ConflictStrategy = 'last_write_wins' | 'server_wins' | 'local_wins';

export interface ConflictResolution<T = any> {
  resolved: T;
  resolution: 'local_wins' | 'server_wins' | 'merged';
  shouldSync: boolean;
}

export class ConflictResolver {
  async resolve<T extends { _lastModified?: number; updatedAt?: number }>(
    localData: T,
    serverData: T,
    entityType: EntityType,
    entityLocalId: string,
    entityServerId: number | null,
    strategy: ConflictStrategy = 'last_write_wins'
  ): Promise<ConflictResolution<T>> {
    console.log(`[ConflictResolver] Resolving conflict for ${entityType} ${entityLocalId}`, {
      strategy,
      localModified: localData._lastModified,
      serverUpdated: serverData.updatedAt
    });

    let resolution: 'local_wins' | 'server_wins' | 'merged';
    let resolved: T;
    let shouldSync: boolean;

    switch (strategy) {
      case 'last_write_wins':
        const localTimestamp = localData._lastModified || 0;
        const serverTimestamp = serverData.updatedAt || 0;
        
        if (localTimestamp > serverTimestamp) {
          resolution = 'local_wins';
          resolved = localData;
          shouldSync = true;
          console.log(`[ConflictResolver] Local wins (${localTimestamp} > ${serverTimestamp})`);
        } else {
          resolution = 'server_wins';
          resolved = serverData;
          shouldSync = false;
          console.log(`[ConflictResolver] Server wins (${serverTimestamp} >= ${localTimestamp})`);
        }
        break;

      case 'server_wins':
        resolution = 'server_wins';
        resolved = serverData;
        shouldSync = false;
        break;

      case 'local_wins':
        resolution = 'local_wins';
        resolved = localData;
        shouldSync = true;
        break;

      default:
        throw new Error(`Unknown conflict strategy: ${strategy}`);
    }

    await this.logConflict(
      entityType,
      entityLocalId,
      entityServerId,
      localData,
      serverData,
      resolution
    );

    return { resolved, resolution, shouldSync };
  }

  private async logConflict(
    entityType: EntityType,
    entityLocalId: string,
    entityServerId: number | null,
    localData: any,
    serverData: any,
    resolution: 'local_wins' | 'server_wins' | 'merged'
  ): Promise<void> {
    try {
      await localDB.addConflictLog({
        entityType,
        entityLocalId,
        entityServerId,
        localData: JSON.stringify(localData),
        serverData: JSON.stringify(serverData),
        resolution
      });
      
      console.log(`[ConflictResolver] Conflict logged: ${entityType} ${entityLocalId} - ${resolution}`);
    } catch (error) {
      console.error('[ConflictResolver] Error logging conflict:', error);
    }
  }
}

export const conflictResolver = new ConflictResolver();
