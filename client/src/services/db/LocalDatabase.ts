import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { Capacitor } from '@capacitor/core';
import { nanoid } from 'nanoid';
import {
  CREATE_TABLES_SQL,
  DB_SCHEMA_VERSION,
  ClientLocal,
  ServiceOrderLocal,
  BudgetLocal,
  SyncQueueItem,
  SyncMetadata,
  ConflictLog,
  LocalImage,
  EntityType,
  OperationType,
  SyncStatus
} from './schema-local';

const DB_NAME = 'gsa_offline_db';

export class LocalDatabase {
  private sqlite: SQLiteConnection;
  private db: SQLiteDBConnection | null = null;
  private isInitialized = false;

  constructor() {
    this.sqlite = new SQLiteConnection(CapacitorSQLite);
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('[LocalDatabase] Already initialized, skipping');
      return;
    }

    try {
      const platform = Capacitor.getPlatform();
      console.log('[LocalDatabase] Platform detected:', platform);
      
      if (platform === 'web') {
        console.warn('SQLite not fully supported on web platform');
        return;
      }

      // No permissions needed - plugin uses app-internal storage (API 19+)
      console.log('[LocalDatabase] Starting initialization...');
      
      // Check connections consistency
      console.log('[LocalDatabase] Checking connections consistency...');
      const ret = await this.sqlite.checkConnectionsConsistency();
      console.log('[LocalDatabase] Consistency check result:', ret.result);
      
      const isConn = (await this.sqlite.isConnection(DB_NAME, false)).result;
      console.log('[LocalDatabase] Connection exists:', isConn);

      if (ret.result && isConn) {
        console.log('[LocalDatabase] Retrieving existing connection...');
        this.db = await this.sqlite.retrieveConnection(DB_NAME, false);
      } else {
        console.log('[LocalDatabase] Creating new connection...');
        this.db = await this.sqlite.createConnection(
          DB_NAME,
          false,
          'no-encryption',
          DB_SCHEMA_VERSION,
          false
        );
      }

      console.log('[LocalDatabase] Opening database...');
      try {
        await this.db.open();
        console.log('[LocalDatabase] Database opened successfully');
      } catch (openError) {
        const errorMsg = openError instanceof Error ? openError.message : String(openError);
        console.log('[LocalDatabase] Open failed:', errorMsg);
        
        // Check if it's an encryption mismatch error
        if (errorMsg.includes('encrypted') || errorMsg.includes('file is not a database')) {
          console.log('[LocalDatabase] Detected encrypted database from previous build');
          console.log('[LocalDatabase] Attempting recovery: deleting old database...');
          
          try {
            // Close and deregister the failed connection
            if (this.db) {
              try {
                await this.db.close();
              } catch (e) {
                console.log('[LocalDatabase] Close failed (expected):', e);
              }
            }
            
            // Deregister connection from plugin registry
            try {
              const connExists = (await this.sqlite.isConnection(DB_NAME, false)).result;
              if (connExists) {
                await this.sqlite.closeConnection(DB_NAME, false);
                console.log('[LocalDatabase] Connection closed and deregistered');
              }
            } catch (e) {
              console.log('[LocalDatabase] Connection cleanup failed (expected):', e);
            }
            
            // Delete the old database
            const isDBExists = (await CapacitorSQLite.isDatabase({ database: DB_NAME })).result;
            if (isDBExists) {
              console.warn('⚠️  [LocalDatabase] WARNING: Deleting old encrypted database. Offline data created before this update will be lost.');
              console.log('[LocalDatabase] Deleting old encrypted database...');
              await CapacitorSQLite.deleteDatabase({ database: DB_NAME });
              console.log('[LocalDatabase] ✅ Old database deleted successfully');
            }
            
            // Create fresh connection
            console.log('[LocalDatabase] Creating fresh connection...');
            this.db = await this.sqlite.createConnection(
              DB_NAME,
              false,
              'no-encryption',
              DB_SCHEMA_VERSION,
              false
            );
            
            // Try opening again
            console.log('[LocalDatabase] Opening fresh database...');
            await this.db.open();
            console.log('[LocalDatabase] ✅ Database opened successfully after recovery');
          } catch (recoveryError) {
            console.error('[LocalDatabase] Recovery failed:', recoveryError);
            throw new Error(`Failed to recover from encrypted database: ${recoveryError instanceof Error ? recoveryError.message : String(recoveryError)}`);
          }
        } else {
          // Different error, rethrow
          throw openError;
        }
      }
      
      console.log('[LocalDatabase] Creating tables...');
      await this.createTables();
      console.log('[LocalDatabase] Tables created successfully');
      
      console.log('[LocalDatabase] Initializing metadata...');
      await this.initializeMetadata();
      console.log('[LocalDatabase] Metadata initialized successfully');
      
      this.isInitialized = true;
      console.log('[LocalDatabase] ✅ Initialization completed successfully');
    } catch (error) {
      console.error('[LocalDatabase] ❌ Initialization failed');
      console.error('[LocalDatabase] Error type:', typeof error);
      console.error('[LocalDatabase] Error message:', error instanceof Error ? error.message : String(error));
      console.error('[LocalDatabase] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      console.error('[LocalDatabase] Full error:', JSON.stringify(error, null, 2));
      
      // Throw with more context
      throw new Error(`Failed to initialize LocalDatabase: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.execute(CREATE_TABLES_SQL);
    console.log('[LocalDatabase] Tables created');
  }

  private async initializeMetadata(): Promise<void> {
    try {
      const schemaVersion = await this.getMetadata('schema_version');
      const currentVersion = schemaVersion ? parseInt(schemaVersion) : 0;

      console.log(`[LocalDatabase] Metadata check: schema_version=${currentVersion} (current app=${DB_SCHEMA_VERSION})`);

      if (currentVersion === 0) {
        console.log('[LocalDatabase] No metadata found — creating new schema...');
        await this.createOrResetDatabase();
        return;
      }

      if (currentVersion < DB_SCHEMA_VERSION) {
        console.log(`[LocalDatabase] Migrating schema from v${currentVersion} → v${DB_SCHEMA_VERSION}`);
        await this.migrateSchema(currentVersion);
        await this.setMetadata('schema_version', DB_SCHEMA_VERSION.toString());
        // Verifica integridade após migração
        console.log('[LocalDatabase] Verifying schema integrity after migration...');
        await this.verifySchemaIntegrity();
      } else if (currentVersion > DB_SCHEMA_VERSION) {
        console.warn('[LocalDatabase] Warning: Local schema is newer than app version. Rebuilding to maintain compatibility...');
        await this.createOrResetDatabase();
      } else {
        console.log('[LocalDatabase] Schema already up to date — verifying structure...');
        await this.verifySchemaIntegrity();
      }

    } catch (err: any) {
      console.error('[LocalDatabase] Metadata initialization failed:', err);
      console.warn('[LocalDatabase] Attempting full rebuild of local database...');
      await this.createOrResetDatabase();
    }
  }

  /**
   * Verifica se o schema local contém todas as colunas esperadas e se estão corretas.
   * Detecta constraints incorretas (ex: adminValue NOT NULL) e força reconstrução.
   */
  private async verifySchemaIntegrity(): Promise<void> {
    if (!this.db) return;
    
    try {
      const result = await this.db.query(`PRAGMA table_info(service_orders_cache);`);
      const columns = result.values || [];

      // Busca informação sobre a coluna adminValue
      const adminValueCol = columns.find((col: any) => col.name === 'adminValue');

      if (!adminValueCol) {
        console.warn('[LocalDatabase] Column "adminValue" missing — rebuilding table...');
        await this.db.execute('DROP TABLE IF EXISTS service_orders_cache;');
        await this.createTables();
        return;
      }

      // Verifica se adminValue tem constraint NOT NULL (notnull = 1)
      if (adminValueCol.notnull === 1) {
        console.warn('[LocalDatabase] Column "adminValue" has NOT NULL constraint — rebuilding table...');
        console.warn('[LocalDatabase] This indicates a corrupted v1 schema. Forcing rebuild...');
        await this.db.execute('DROP TABLE IF EXISTS service_orders_cache;');
        await this.createTables();
        return;
      }

      console.log('[LocalDatabase] Schema integrity verified ✅ (adminValue is nullable)');
    } catch (err) {
      console.error('[LocalDatabase] Schema integrity check failed:', err);
      await this.createOrResetDatabase();
    }
  }

  /**
   * Cria ou reseta completamente o banco local.
   */
  private async createOrResetDatabase(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    console.log('[LocalDatabase] Rebuilding entire database schema...');
    await this.db.execute('DROP TABLE IF EXISTS service_orders_cache;');
    await this.db.execute('DROP TABLE IF EXISTS budgets_cache;');
    await this.db.execute('DROP TABLE IF EXISTS users_cache;');

    // Cria novamente todas as tabelas
    await this.createTables();

    await this.setMetadata('schema_version', DB_SCHEMA_VERSION.toString());
    await this.setMetadata('last_sync', '0');
    await this.setMetadata('sync_enabled', 'true');

    console.log('[LocalDatabase] ✅ Database fully rebuilt and metadata reinitialized.');
  }

  private async migrateSchema(fromVersion: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Migration from v1 to v2: Make adminValue nullable in service_orders_cache
    if (fromVersion < 2) {
      console.log('[LocalDatabase] Applying migration v1 → v2: Making adminValue nullable');
      
      try {
        // SQLite doesn't support ALTER COLUMN, so we need to recreate the table
        await this.db.execute(`
          -- Create temporary table with new schema
          CREATE TABLE IF NOT EXISTS service_orders_cache_new (
            id INTEGER PRIMARY KEY,
            clientId INTEGER NOT NULL,
            technicianId INTEGER NOT NULL,
            vehicle TEXT NOT NULL,
            plate TEXT,
            chassis TEXT,
            serviceType TEXT NOT NULL,
            awCount INTEGER,
            workedParts TEXT,
            adminValue REAL,
            serviceValue REAL,
            status TEXT,
            notes TEXT,
            images TEXT,
            date INTEGER NOT NULL,
            createdAt INTEGER NOT NULL,
            cachedAt INTEGER NOT NULL
          );
        `);

        // Copy data from old table if it exists (adminValue will be NULL for records without it)
        try {
          await this.db.execute(`
            INSERT OR IGNORE INTO service_orders_cache_new
            SELECT * FROM service_orders_cache;
          `);
        } catch (err) {
          // Table might not exist or be empty, that's okay
          console.log('[LocalDatabase] No data to migrate from service_orders_cache');
        }

        // Drop old table and rename new one
        await this.db.execute(`
          DROP TABLE IF EXISTS service_orders_cache;
          ALTER TABLE service_orders_cache_new RENAME TO service_orders_cache;
        `);
        
        console.log('[LocalDatabase] Migration v1 → v2 completed successfully');
      } catch (error) {
        console.error('[LocalDatabase] Migration v1 → v2 failed:', error);
        // If migration fails, we'll just recreate the table from scratch
        await this.db.execute('DROP TABLE IF EXISTS service_orders_cache');
        await this.db.execute('DROP TABLE IF EXISTS service_orders_cache_new');
        throw error;
      }
    }
  }

  async close(): Promise<void> {
    if (this.db) {
      await this.db.close();
      await this.sqlite.closeConnection(DB_NAME, false);
      this.isInitialized = false;
    }
  }

  async getDiagnostics(): Promise<{
    isInitialized: boolean;
    hasConnection: boolean;
    platform: string;
    canWrite: boolean;
  }> {
    const platform = Capacitor.getPlatform();
    
    let canWrite = false;
    if (this.db && this.isInitialized) {
      try {
        await this.setMetadata('test_key', Date.now().toString());
        canWrite = true;
      } catch (e) {
        console.error('[LocalDatabase] Write test failed:', e);
      }
    }
    
    return {
      isInitialized: this.isInitialized,
      hasConnection: !!this.db,
      platform,
      canWrite
    };
  }

  async getMetadata(key: string): Promise<string | null> {
    if (!this.db) return null;
    
    const result = await this.db.query(
      'SELECT value FROM sync_metadata WHERE key = ?',
      [key]
    );
    
    return result.values && result.values.length > 0
      ? result.values[0].value
      : null;
  }

  async setMetadata(key: string, value: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.run(
      `INSERT OR REPLACE INTO sync_metadata (key, value, updatedAt) 
       VALUES (?, ?, ?)`,
      [key, value, Date.now()]
    );
  }

  async addClient(client: Omit<ClientLocal, '_localId' | '_syncStatus' | '_lastModified' | '_operation' | '_syncAttempts' | '_errorMessage'>): Promise<ClientLocal> {
    if (!this.db) throw new Error('Database not initialized');

    const localId = `client_${nanoid()}`;
    const now = Date.now();
    
    const newClient: ClientLocal = {
      _localId: localId,
      _serverId: client._serverId || null,
      _syncStatus: 'pending',
      _lastModified: now,
      _operation: 'create',
      _syncAttempts: 0,
      _errorMessage: null,
      name: client.name,
      location: client.location,
      createdAt: client.createdAt
    };

    await this.db.run(
      `INSERT INTO clients_local 
       (_localId, _serverId, _syncStatus, _lastModified, _operation, _syncAttempts, _errorMessage, name, location, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newClient._localId,
        newClient._serverId,
        newClient._syncStatus,
        newClient._lastModified,
        newClient._operation,
        newClient._syncAttempts,
        newClient._errorMessage,
        newClient.name,
        newClient.location,
        newClient.createdAt
      ]
    );

    await this.addToSyncQueue('client', localId, 'create', newClient);
    return newClient;
  }

  async updateClient(localId: string, updates: Partial<ClientLocal>): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const now = Date.now();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.name !== undefined) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.location !== undefined) {
      fields.push('location = ?');
      values.push(updates.location);
    }

    fields.push('_lastModified = ?', '_syncStatus = ?', '_operation = ?');
    values.push(now, 'pending', 'update', localId);

    await this.db.run(
      `UPDATE clients_local SET ${fields.join(', ')} WHERE _localId = ?`,
      values
    );

    const client = await this.getClient(localId);
    if (client) {
      await this.addToSyncQueue('client', localId, 'update', client);
    }
  }

  async getClient(localId: string): Promise<ClientLocal | null> {
    if (!this.db) return null;

    const result = await this.db.query(
      'SELECT * FROM clients_local WHERE _localId = ?',
      [localId]
    );

    return result.values && result.values.length > 0
      ? result.values[0] as ClientLocal
      : null;
  }

  async getAllClients(): Promise<ClientLocal[]> {
    if (!this.db) return [];

    const result = await this.db.query(
      'SELECT * FROM clients_local WHERE _operation != ? ORDER BY createdAt DESC',
      ['delete']
    );

    return result.values as ClientLocal[] || [];
  }

  async deleteClient(localId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const client = await this.getClient(localId);
    if (!client) return;

    if (client._serverId) {
      await this.db.run(
        `UPDATE clients_local 
         SET _operation = ?, _syncStatus = ?, _lastModified = ?
         WHERE _localId = ?`,
        ['delete', 'pending', Date.now(), localId]
      );
      await this.addToSyncQueue('client', localId, 'delete', client);
    } else {
      await this.db.run('DELETE FROM clients_local WHERE _localId = ?', [localId]);
      await this.db.run('DELETE FROM sync_queue WHERE entityLocalId = ?', [localId]);
    }
  }

  async addServiceOrder(order: Omit<ServiceOrderLocal, '_localId' | '_syncStatus' | '_lastModified' | '_operation' | '_syncAttempts' | '_errorMessage'>): Promise<ServiceOrderLocal> {
    console.log('[LocalDatabase] addServiceOrder called');
    console.log('[LocalDatabase] isInitialized:', this.isInitialized);
    console.log('[LocalDatabase] db exists:', !!this.db);
    
    if (!this.isInitialized) {
      const error = new Error('Database not initialized - call initialize() first');
      console.error('[LocalDatabase]', error.message);
      throw error;
    }
    
    if (!this.db) {
      const error = new Error('Database connection is null');
      console.error('[LocalDatabase]', error.message);
      throw error;
    }

    const localId = `so_${nanoid()}`;
    const now = Date.now();
    
    const newOrder: ServiceOrderLocal = {
      _localId: localId,
      _serverId: order._serverId || null,
      _syncStatus: 'pending',
      _lastModified: now,
      _operation: 'create',
      _syncAttempts: 0,
      _errorMessage: null,
      clientId: order.clientId,
      clientLocalId: order.clientLocalId,
      technicianId: order.technicianId,
      vehicle: order.vehicle,
      plate: order.plate,
      chassis: order.chassis,
      serviceType: order.serviceType,
      workedParts: order.workedParts,
      awCount: order.awCount,
      serviceValue: order.serviceValue,
      adminValue: order.adminValue,
      status: order.status,
      date: order.date,
      images: order.images,
      notes: order.notes,
      createdAt: order.createdAt
    };

    console.log('[LocalDatabase] Inserting service order:', localId);
    await this.db.run(
      `INSERT INTO service_orders_local 
       (_localId, _serverId, _syncStatus, _lastModified, _operation, _syncAttempts, _errorMessage,
        clientId, clientLocalId, technicianId, vehicle, plate, chassis, serviceType, workedParts,
        awCount, serviceValue, adminValue, status, date, images, notes, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newOrder._localId, newOrder._serverId, newOrder._syncStatus, newOrder._lastModified,
        newOrder._operation, newOrder._syncAttempts, newOrder._errorMessage,
        newOrder.clientId, newOrder.clientLocalId, newOrder.technicianId, newOrder.vehicle,
        newOrder.plate, newOrder.chassis, newOrder.serviceType, newOrder.workedParts,
        newOrder.awCount, newOrder.serviceValue, newOrder.adminValue, newOrder.status,
        newOrder.date, newOrder.images, newOrder.notes, newOrder.createdAt
      ]
    );

    console.log('[LocalDatabase] Adding to sync queue:', localId);
    await this.addToSyncQueue('service_order', localId, 'create', newOrder);
    console.log('[LocalDatabase] Service order created successfully:', localId);
    return newOrder;
  }

  async getAllServiceOrders(): Promise<ServiceOrderLocal[]> {
    if (!this.db) return [];

    const result = await this.db.query(
      'SELECT * FROM service_orders_local WHERE _operation != ? ORDER BY date DESC',
      ['delete']
    );

    return result.values as ServiceOrderLocal[] || [];
  }

  async getServiceOrder(localId: string): Promise<ServiceOrderLocal | null> {
    if (!this.db) return null;

    const result = await this.db.query(
      'SELECT * FROM service_orders_local WHERE _localId = ?',
      [localId]
    );

    return result.values && result.values.length > 0
      ? result.values[0] as ServiceOrderLocal
      : null;
  }

  async updateServiceOrder(localId: string, updates: Partial<ServiceOrderLocal>): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const now = Date.now();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.clientId !== undefined) {
      fields.push('clientId = ?');
      values.push(updates.clientId);
    }
    if (updates.vehicle !== undefined) {
      fields.push('vehicle = ?');
      values.push(updates.vehicle);
    }
    if (updates.plate !== undefined) {
      fields.push('plate = ?');
      values.push(updates.plate);
    }
    if (updates.chassis !== undefined) {
      fields.push('chassis = ?');
      values.push(updates.chassis);
    }
    if (updates.serviceType !== undefined) {
      fields.push('serviceType = ?');
      values.push(updates.serviceType);
    }
    if (updates.workedParts !== undefined) {
      fields.push('workedParts = ?');
      values.push(updates.workedParts);
    }
    if (updates.awCount !== undefined) {
      fields.push('awCount = ?');
      values.push(updates.awCount);
    }
    if (updates.serviceValue !== undefined) {
      fields.push('serviceValue = ?');
      values.push(updates.serviceValue);
    }
    if (updates.adminValue !== undefined) {
      fields.push('adminValue = ?');
      values.push(updates.adminValue);
    }
    if (updates.status !== undefined) {
      fields.push('status = ?');
      values.push(updates.status);
    }
    if (updates.date !== undefined) {
      fields.push('date = ?');
      values.push(updates.date);
    }
    if (updates.images !== undefined) {
      fields.push('images = ?');
      values.push(updates.images);
    }
    if (updates.notes !== undefined) {
      fields.push('notes = ?');
      values.push(updates.notes);
    }

    fields.push('_lastModified = ?', '_syncStatus = ?', '_operation = ?');
    values.push(now, 'pending', 'update', localId);

    await this.db.run(
      `UPDATE service_orders_local SET ${fields.join(', ')} WHERE _localId = ?`,
      values
    );

    const serviceOrder = await this.getServiceOrder(localId);
    if (serviceOrder) {
      await this.addToSyncQueue('service_order', localId, 'update', serviceOrder);
    }
  }

  async deleteServiceOrder(localId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const serviceOrder = await this.getServiceOrder(localId);
    if (!serviceOrder) return;

    if (serviceOrder._serverId) {
      await this.db.run(
        `UPDATE service_orders_local 
         SET _operation = ?, _syncStatus = ?, _lastModified = ?
         WHERE _localId = ?`,
        ['delete', 'pending', Date.now(), localId]
      );
      await this.addToSyncQueue('service_order', localId, 'delete', serviceOrder);
    } else {
      await this.db.run('DELETE FROM service_orders_local WHERE _localId = ?', [localId]);
      await this.db.run('DELETE FROM sync_queue WHERE entityLocalId = ?', [localId]);
      await this.db.run('DELETE FROM local_images WHERE entityLocalId = ?', [localId]);
    }
  }

  async addLocalImage(entityType: EntityType, entityLocalId: string, base64Data: string): Promise<LocalImage> {
    if (!this.db) throw new Error('Database not initialized');

    const imageId = `img_${nanoid()}`;
    const now = Date.now();

    const newImage: LocalImage = {
      id: imageId,
      entityType,
      entityLocalId,
      base64Data,
      uploaded: false,
      cloudinaryUrl: null,
      createdAt: now
    };

    await this.db.run(
      `INSERT INTO local_images (id, entityType, entityLocalId, base64Data, uploaded, cloudinaryUrl, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [imageId, entityType, entityLocalId, base64Data, 0, null, now]
    );

    return newImage;
  }

  async getLocalImages(entityType: EntityType, entityLocalId: string): Promise<LocalImage[]> {
    if (!this.db) return [];

    const result = await this.db.query(
      'SELECT * FROM local_images WHERE entityType = ? AND entityLocalId = ?',
      [entityType, entityLocalId]
    );

    return result.values as LocalImage[] || [];
  }

  async updateLocalImage(id: string, cloudinaryUrl: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.run(
      'UPDATE local_images SET uploaded = ?, cloudinaryUrl = ? WHERE id = ?',
      [1, cloudinaryUrl, id]
    );
  }

  async addBudget(budget: Omit<BudgetLocal, '_localId' | '_syncStatus' | '_lastModified' | '_operation' | '_syncAttempts' | '_errorMessage'>): Promise<BudgetLocal> {
    if (!this.db) throw new Error('Database not initialized');

    const localId = `budget_${nanoid()}`;
    const now = Date.now();
    
    const newBudget: BudgetLocal = {
      _localId: localId,
      _serverId: budget._serverId || null,
      _syncStatus: 'pending',
      _lastModified: now,
      _operation: 'create',
      _syncAttempts: 0,
      _errorMessage: null,
      date: budget.date,
      clientId: budget.clientId,
      clientLocalId: budget.clientLocalId,
      vehicle: budget.vehicle,
      plate: budget.plate,
      chassis: budget.chassis,
      vehicleDamage: budget.vehicleDamage,
      vehicleImage: budget.vehicleImage,
      images: budget.images,
      totalValue: budget.totalValue,
      totalAW: budget.totalAW,
      status: budget.status,
      createdAt: budget.createdAt
    };

    await this.db.run(
      `INSERT INTO budgets_local 
       (_localId, _serverId, _syncStatus, _lastModified, _operation, _syncAttempts, _errorMessage,
        date, clientId, clientLocalId, vehicle, plate, chassis, vehicleDamage, vehicleImage,
        images, totalValue, totalAW, status, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newBudget._localId, newBudget._serverId, newBudget._syncStatus, newBudget._lastModified,
        newBudget._operation, newBudget._syncAttempts, newBudget._errorMessage,
        newBudget.date, newBudget.clientId, newBudget.clientLocalId, newBudget.vehicle,
        newBudget.plate, newBudget.chassis, newBudget.vehicleDamage, newBudget.vehicleImage,
        newBudget.images, newBudget.totalValue, newBudget.totalAW, newBudget.status, newBudget.createdAt
      ]
    );

    await this.addToSyncQueue('budget', localId, 'create', newBudget);
    return newBudget;
  }

  async getAllBudgets(): Promise<BudgetLocal[]> {
    if (!this.db) return [];

    const result = await this.db.query(
      'SELECT * FROM budgets_local WHERE _operation != ? ORDER BY date DESC',
      ['delete']
    );

    return result.values as BudgetLocal[] || [];
  }

  async getBudget(localId: string): Promise<BudgetLocal | null> {
    if (!this.db) return null;

    const result = await this.db.query(
      'SELECT * FROM budgets_local WHERE _localId = ?',
      [localId]
    );

    return result.values && result.values.length > 0
      ? result.values[0] as BudgetLocal
      : null;
  }

  async updateBudget(localId: string, updates: Partial<BudgetLocal>): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const now = Date.now();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.date !== undefined) {
      fields.push('date = ?');
      values.push(updates.date);
    }
    if (updates.clientId !== undefined) {
      fields.push('clientId = ?');
      values.push(updates.clientId);
    }
    if (updates.vehicle !== undefined) {
      fields.push('vehicle = ?');
      values.push(updates.vehicle);
    }
    if (updates.plate !== undefined) {
      fields.push('plate = ?');
      values.push(updates.plate);
    }
    if (updates.chassis !== undefined) {
      fields.push('chassis = ?');
      values.push(updates.chassis);
    }
    if (updates.vehicleDamage !== undefined) {
      fields.push('vehicleDamage = ?');
      values.push(updates.vehicleDamage);
    }
    if (updates.vehicleImage !== undefined) {
      fields.push('vehicleImage = ?');
      values.push(updates.vehicleImage);
    }
    if (updates.images !== undefined) {
      fields.push('images = ?');
      values.push(updates.images);
    }
    if (updates.totalValue !== undefined) {
      fields.push('totalValue = ?');
      values.push(updates.totalValue);
    }
    if (updates.totalAW !== undefined) {
      fields.push('totalAW = ?');
      values.push(updates.totalAW);
    }
    if (updates.status !== undefined) {
      fields.push('status = ?');
      values.push(updates.status);
    }

    fields.push('_lastModified = ?', '_syncStatus = ?', '_operation = ?');
    values.push(now, 'pending', 'update', localId);

    await this.db.run(
      `UPDATE budgets_local SET ${fields.join(', ')} WHERE _localId = ?`,
      values
    );

    const budget = await this.getBudget(localId);
    if (budget) {
      await this.addToSyncQueue('budget', localId, 'update', budget);
    }
  }

  async deleteBudget(localId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const budget = await this.getBudget(localId);
    if (!budget) return;

    if (budget._serverId) {
      await this.db.run(
        `UPDATE budgets_local 
         SET _operation = ?, _syncStatus = ?, _lastModified = ?
         WHERE _localId = ?`,
        ['delete', 'pending', Date.now(), localId]
      );
      await this.addToSyncQueue('budget', localId, 'delete', budget);
    } else {
      await this.db.run('DELETE FROM budgets_local WHERE _localId = ?', [localId]);
      await this.db.run('DELETE FROM sync_queue WHERE entityLocalId = ?', [localId]);
      await this.db.run('DELETE FROM local_images WHERE entityLocalId = ?', [localId]);
    }
  }

  async addToSyncQueue(
    entityType: EntityType,
    entityLocalId: string,
    operation: OperationType,
    payload: any,
    priority: number = 2
  ): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const existing = await this.db.query(
      'SELECT id FROM sync_queue WHERE entityLocalId = ?',
      [entityLocalId]
    );

    if (existing.values && existing.values.length > 0) {
      await this.db.run(
        `UPDATE sync_queue SET operation = ?, payload = ?, attempts = 0, error = NULL
         WHERE entityLocalId = ?`,
        [operation, JSON.stringify(payload), entityLocalId]
      );
    } else {
      await this.db.run(
        `INSERT INTO sync_queue (entityType, entityLocalId, operation, payload, createdAt, attempts, priority)
         VALUES (?, ?, ?, ?, ?, 0, ?)`,
        [entityType, entityLocalId, operation, JSON.stringify(payload), Date.now(), priority]
      );
    }
  }

  async getSyncQueue(): Promise<SyncQueueItem[]> {
    if (!this.db) return [];

    const result = await this.db.query(
      'SELECT * FROM sync_queue ORDER BY priority ASC, createdAt ASC LIMIT 50'
    );

    return result.values as SyncQueueItem[] || [];
  }

  async removFromSyncQueue(id: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.run('DELETE FROM sync_queue WHERE id = ?', [id]);
  }

  async updateSyncStatus(
    localId: string,
    tableName: string,
    status: SyncStatus,
    serverId?: number,
    errorMessage?: string
  ): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const fields = ['_syncStatus = ?', '_lastModified = ?'];
    const values: any[] = [status, Date.now()];

    if (serverId !== undefined) {
      fields.push('_serverId = ?');
      values.push(serverId);
    }

    if (errorMessage !== undefined) {
      fields.push('_errorMessage = ?');
      values.push(errorMessage);
    }

    values.push(localId);

    await this.db.run(
      `UPDATE ${tableName} SET ${fields.join(', ')} WHERE _localId = ?`,
      values
    );
  }

  async getPendingCount(): Promise<number> {
    if (!this.db) return 0;

    const result = await this.db.query(
      'SELECT COUNT(*) as count FROM sync_queue'
    );

    return result.values && result.values.length > 0 ? result.values[0].count : 0;
  }

  async addConflictLog(conflict: Omit<ConflictLog, 'id' | 'createdAt' | 'resolvedAt'>): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.run(
      `INSERT INTO conflict_log (entityType, entityLocalId, entityServerId, localData, serverData, resolution, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        conflict.entityType,
        conflict.entityLocalId,
        conflict.entityServerId,
        conflict.localData,
        conflict.serverData,
        conflict.resolution,
        Date.now()
      ]
    );
  }

  async incrementSyncAttempts(entityLocalId: string, tableName: string, errorMessage?: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const fields = ['_syncAttempts = _syncAttempts + 1', '_lastModified = ?', '_syncStatus = ?'];
    const values: any[] = [Date.now(), 'error'];

    if (errorMessage) {
      fields.push('_errorMessage = ?');
      values.push(errorMessage);
    }

    values.push(entityLocalId);

    await this.db.run(
      `UPDATE ${tableName} SET ${fields.join(', ')} WHERE _localId = ?`,
      values
    );
  }

  async updateSyncQueueAttempts(queueId: number, errorMessage?: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const fields = ['attempts = attempts + 1'];
    const values: any[] = [];

    if (errorMessage) {
      fields.push('error = ?');
      values.push(errorMessage);
    }

    values.push(queueId);

    await this.db.run(
      `UPDATE sync_queue SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
  }

  async resolveClientLocalId(clientLocalId: string): Promise<number | null> {
    if (!this.db) return null;

    const result = await this.db.query(
      'SELECT _serverId FROM clients_local WHERE _localId = ?',
      [clientLocalId]
    );

    return result.values && result.values.length > 0 && result.values[0]._serverId
      ? result.values[0]._serverId
      : null;
  }

  async cacheUsers(users: any[]): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.run('DELETE FROM users_cache');
    
    const now = Date.now();
    for (const user of users) {
      await this.db.run(
        `INSERT OR REPLACE INTO users_cache (id, username, name, role, fiscalName, nif, cachedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [user.id, user.username, user.name, user.role, user.fiscalName || null, user.nif || null, now]
      );
    }
    
    await this.setMetadata('last_users_download', now.toString());
  }

  async getCachedUsers(): Promise<any[]> {
    if (!this.db) return [];
    
    const result = await this.db.query('SELECT * FROM users_cache ORDER BY name');
    return result.values || [];
  }

  async cacheBudgets(budgets: any[]): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.run('DELETE FROM budgets_cache');
    
    const now = Date.now();
    for (const budget of budgets) {
      const imagesJson = budget.images ? JSON.stringify(budget.images) : null;
      const vehicleDamageJson = budget.vehicleDamage ? JSON.stringify(budget.vehicleDamage) : null;
      
      await this.db.run(
        `INSERT OR REPLACE INTO budgets_cache 
         (id, date, clientId, vehicle, plate, chassis, vehicleDamage, vehicleImage, images, totalValue, totalAW, status, createdAt, cachedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          budget.id,
          new Date(budget.date).getTime(),
          budget.clientId || null,
          budget.vehicle,
          budget.plate || null,
          budget.chassis || null,
          vehicleDamageJson,
          budget.vehicleImage || null,
          imagesJson,
          budget.totalValue || null,
          budget.totalAW || null,
          budget.status,
          new Date(budget.createdAt).getTime(),
          now
        ]
      );
    }
    
    await this.setMetadata('last_budgets_download', now.toString());
  }

  async getCachedBudgets(): Promise<any[]> {
    if (!this.db) return [];
    
    const result = await this.db.query('SELECT * FROM budgets_cache ORDER BY date DESC');
    if (!result.values) return [];
    
    return result.values.map(budget => ({
      ...budget,
      images: budget.images ? JSON.parse(budget.images) : null,
      vehicleDamage: budget.vehicleDamage ? JSON.parse(budget.vehicleDamage) : null
    }));
  }

  async cacheServiceOrders(orders: any[]): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.run('DELETE FROM service_orders_cache');
    
    const now = Date.now();
    for (const order of orders) {
      const workedPartsJson = order.workedParts ? JSON.stringify(order.workedParts) : null;
      const imagesJson = order.images ? JSON.stringify(order.images) : null;
      
      await this.db.run(
        `INSERT OR REPLACE INTO service_orders_cache 
         (id, clientId, technicianId, vehicle, plate, chassis, serviceType, awCount, workedParts, adminValue, serviceValue, status, notes, images, date, createdAt, cachedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          order.id,
          order.clientId,
          order.technicianId,
          order.vehicle,
          order.plate || null,
          order.chassis || null,
          order.serviceType,
          order.awCount || null,
          workedPartsJson,
          order.adminValue ?? null,
          order.serviceValue || null,
          order.status || null,
          order.notes || null,
          imagesJson,
          new Date(order.date).getTime(),
          new Date(order.createdAt).getTime(),
          now
        ]
      );
    }
    
    await this.setMetadata('last_orders_download', now.toString());
  }

  async getCachedServiceOrders(): Promise<any[]> {
    if (!this.db) return [];
    
    const result = await this.db.query('SELECT * FROM service_orders_cache ORDER BY date DESC');
    if (!result.values) return [];
    
    return result.values.map(order => ({
      ...order,
      workedParts: order.workedParts ? JSON.parse(order.workedParts) : null,
      images: order.images ? JSON.parse(order.images) : null
    }));
  }

  async clearAll(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.execute(`
      DELETE FROM clients_local;
      DELETE FROM service_orders_local;
      DELETE FROM budgets_local;
      DELETE FROM sync_queue;
      DELETE FROM local_images;
      DELETE FROM conflict_log;
    `);
  }
}

export const localDB = new LocalDatabase();
