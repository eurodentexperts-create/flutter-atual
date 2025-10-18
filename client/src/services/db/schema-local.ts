export type SyncStatus = 'pending' | 'synced' | 'conflict' | 'error';
export type OperationType = 'create' | 'update' | 'delete';
export type EntityType = 'client' | 'service_order' | 'budget';

export interface BaseLocalEntity {
  _localId: string;
  _serverId: number | null;
  _syncStatus: SyncStatus;
  _lastModified: number;
  _operation: OperationType;
  _syncAttempts: number;
  _errorMessage: string | null;
}

export interface ClientLocal extends BaseLocalEntity {
  name: string;
  location: string;
  createdAt: number;
}

export interface ServiceOrderLocal extends BaseLocalEntity {
  clientId: number | null;
  clientLocalId: string | null;
  technicianId: number | null;
  vehicle: string;
  plate: string | null;
  chassis: string | null;
  serviceType: string;
  workedParts: string | null;
  awCount: number | null;
  serviceValue: number | null;
  adminValue: number | null;
  status: string;
  date: number;
  images: string | null;
  notes: string | null;
  createdAt: number;
}

export interface BudgetLocal extends BaseLocalEntity {
  date: number;
  clientId: number | null;
  clientLocalId: string | null;
  vehicle: string;
  plate: string | null;
  chassis: string | null;
  vehicleDamage: string | null;
  vehicleImage: string | null;
  images: string | null;
  totalValue: number | null;
  totalAW: number | null;
  status: string;
  createdAt: number;
}

export interface SyncQueueItem {
  id: number;
  entityType: EntityType;
  entityLocalId: string;
  operation: OperationType;
  payload: string;
  createdAt: number;
  attempts: number;
  error: string | null;
  priority: number;
}

export interface SyncMetadata {
  id: number;
  key: string;
  value: string;
  updatedAt: number;
}

export interface ConflictLog {
  id: number;
  entityType: EntityType;
  entityLocalId: string;
  entityServerId: number | null;
  localData: string;
  serverData: string;
  resolution: 'pending' | 'local_wins' | 'server_wins' | 'merged' | 'cancelled';
  createdAt: number;
  resolvedAt: number | null;
}

export interface LocalImage {
  id: string;
  entityType: EntityType;
  entityLocalId: string;
  base64Data: string;
  uploaded: boolean;
  cloudinaryUrl: string | null;
  createdAt: number;
}

export const DB_SCHEMA_VERSION = 1;

export const CREATE_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS clients_local (
  _localId TEXT PRIMARY KEY,
  _serverId INTEGER,
  _syncStatus TEXT NOT NULL DEFAULT 'pending',
  _lastModified INTEGER NOT NULL,
  _operation TEXT NOT NULL,
  _syncAttempts INTEGER NOT NULL DEFAULT 0,
  _errorMessage TEXT,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  createdAt INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_clients_local_sync ON clients_local(_syncStatus);
CREATE INDEX IF NOT EXISTS idx_clients_local_server ON clients_local(_serverId);

CREATE TABLE IF NOT EXISTS service_orders_local (
  _localId TEXT PRIMARY KEY,
  _serverId INTEGER,
  _syncStatus TEXT NOT NULL DEFAULT 'pending',
  _lastModified INTEGER NOT NULL,
  _operation TEXT NOT NULL,
  _syncAttempts INTEGER NOT NULL DEFAULT 0,
  _errorMessage TEXT,
  clientId INTEGER,
  clientLocalId TEXT,
  technicianId INTEGER,
  vehicle TEXT NOT NULL,
  plate TEXT,
  chassis TEXT,
  serviceType TEXT NOT NULL,
  workedParts TEXT,
  awCount REAL,
  serviceValue REAL,
  adminValue REAL,
  status TEXT NOT NULL DEFAULT 'in_progress',
  date INTEGER NOT NULL,
  images TEXT,
  notes TEXT,
  createdAt INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_service_orders_local_sync ON service_orders_local(_syncStatus);
CREATE INDEX IF NOT EXISTS idx_service_orders_local_server ON service_orders_local(_serverId);
CREATE INDEX IF NOT EXISTS idx_service_orders_local_client ON service_orders_local(clientId);

CREATE TABLE IF NOT EXISTS budgets_local (
  _localId TEXT PRIMARY KEY,
  _serverId INTEGER,
  _syncStatus TEXT NOT NULL DEFAULT 'pending',
  _lastModified INTEGER NOT NULL,
  _operation TEXT NOT NULL,
  _syncAttempts INTEGER NOT NULL DEFAULT 0,
  _errorMessage TEXT,
  date INTEGER NOT NULL,
  clientId INTEGER,
  clientLocalId TEXT,
  vehicle TEXT NOT NULL,
  plate TEXT,
  chassis TEXT,
  vehicleDamage TEXT,
  vehicleImage TEXT,
  images TEXT,
  totalValue REAL,
  totalAW REAL,
  status TEXT NOT NULL DEFAULT 'draft',
  createdAt INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_budgets_local_sync ON budgets_local(_syncStatus);
CREATE INDEX IF NOT EXISTS idx_budgets_local_server ON budgets_local(_serverId);
CREATE INDEX IF NOT EXISTS idx_budgets_local_client ON budgets_local(clientId);

CREATE TABLE IF NOT EXISTS sync_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entityType TEXT NOT NULL,
  entityLocalId TEXT NOT NULL,
  operation TEXT NOT NULL,
  payload TEXT NOT NULL,
  createdAt INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  priority INTEGER NOT NULL DEFAULT 2
);

CREATE INDEX IF NOT EXISTS idx_sync_queue_priority ON sync_queue(priority, createdAt);

CREATE TABLE IF NOT EXISTS sync_metadata (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS conflict_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entityType TEXT NOT NULL,
  entityLocalId TEXT NOT NULL,
  entityServerId INTEGER,
  localData TEXT NOT NULL,
  serverData TEXT NOT NULL,
  resolution TEXT NOT NULL DEFAULT 'pending',
  createdAt INTEGER NOT NULL,
  resolvedAt INTEGER
);

CREATE INDEX IF NOT EXISTS idx_conflict_log_resolution ON conflict_log(resolution);

CREATE TABLE IF NOT EXISTS local_images (
  id TEXT PRIMARY KEY,
  entityType TEXT NOT NULL,
  entityLocalId TEXT NOT NULL,
  base64Data TEXT NOT NULL,
  uploaded INTEGER NOT NULL DEFAULT 0,
  cloudinaryUrl TEXT,
  createdAt INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_local_images_uploaded ON local_images(uploaded);
CREATE INDEX IF NOT EXISTS idx_local_images_entity ON local_images(entityType, entityLocalId);

CREATE TABLE IF NOT EXISTS users_cache (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  fiscalName TEXT,
  nif TEXT,
  cachedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS budgets_cache (
  id INTEGER PRIMARY KEY,
  date INTEGER NOT NULL,
  clientId INTEGER,
  vehicle TEXT NOT NULL,
  plate TEXT,
  chassis TEXT,
  vehicleDamage TEXT,
  vehicleImage TEXT,
  images TEXT,
  totalValue REAL,
  totalAW REAL,
  status TEXT NOT NULL,
  createdAt INTEGER NOT NULL,
  cachedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS service_orders_cache (
  id INTEGER PRIMARY KEY,
  clientId INTEGER NOT NULL,
  technicianId INTEGER NOT NULL,
  vehicle TEXT NOT NULL,
  plate TEXT,
  chassis TEXT,
  serviceType TEXT NOT NULL,
  awCount INTEGER,
  workedParts TEXT,
  adminValue REAL NOT NULL,
  serviceValue REAL,
  status TEXT,
  notes TEXT,
  images TEXT,
  date INTEGER NOT NULL,
  createdAt INTEGER NOT NULL,
  cachedAt INTEGER NOT NULL
);
`;
