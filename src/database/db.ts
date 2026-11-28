import {
  CapacitorSQLite,
  SQLiteConnection,
  SQLiteDBConnection
} from '@capacitor-community/sqlite'
import { Capacitor } from '@capacitor/core'

export const DB_NAME = 'stamp_collection'
export const DB_VERSION = 1

export const sqlite = new SQLiteConnection(CapacitorSQLite)

let dbInstance: SQLiteDBConnection | null = null
let initPromise: Promise<SQLiteDBConnection> | null = null

export async function persistDatabase(): Promise<void> {
  if (Capacitor.getPlatform() === 'web') {
    try {
      await sqlite.saveToStore(DB_NAME)
    } catch (err) {
      console.warn('Failed to save SQLite database to web store:', err)
    }
  }
}

export async function initializeDatabase(): Promise<SQLiteDBConnection> {
  if (dbInstance && (await dbInstance.isDBOpen()).result) {
    return dbInstance
  }

  if (initPromise) {
    return initPromise
  }

  initPromise = (async () => {
    try {
      if (Capacitor.getPlatform() === 'web') {
        if (typeof document !== 'undefined') {
          let jeepSqlite = document.querySelector('jeep-sqlite')
          if (!jeepSqlite) {
            jeepSqlite = document.createElement('jeep-sqlite')
            jeepSqlite.setAttribute('wasm-path', '/assets')
            document.body.appendChild(jeepSqlite)
          }

          await Promise.race([
            customElements.whenDefined('jeep-sqlite'),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error('jeep-sqlite element registration timed out')), 2000)
            )
          ]).catch((err) => {
            console.warn('Notice while awaiting jeep-sqlite element:', err)
          })

          await sqlite.initWebStore()
        }
      }

      const consistency = await sqlite.checkConnectionsConsistency()
      const connection = await sqlite.isConnection(DB_NAME, false)

      let db: SQLiteDBConnection
      if (consistency.result && connection.result) {
        db = await sqlite.retrieveConnection(DB_NAME, false)
      } else {
        db = await sqlite.createConnection(
          DB_NAME,
          false,
          'no-encryption',
          DB_VERSION,
          false
        )
      }

      const isOpen = await db.isDBOpen()
      if (!isOpen.result) {
        await db.open()
      }

      await db.execute('PRAGMA foreign_keys = ON;')


      const versionResult = await db.query('PRAGMA user_version;')
      const currentVersion = versionResult.values?.[0]
        ? Object.values(versionResult.values[0])[0] as number
        : 0

      if (currentVersion < 1) {
        await db.execute(`
          CREATE TABLE IF NOT EXISTS user_profile (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            home_city_id TEXT NOT NULL,
            installed_at TEXT NOT NULL,
            last_known_city_id TEXT
          );

          CREATE TABLE IF NOT EXISTS city_progress (
            city_id TEXT PRIMARY KEY,
            visits INTEGER NOT NULL DEFAULT 0,
            required_visits INTEGER NOT NULL,
            remaining_visits INTEGER NOT NULL DEFAULT 0,
            collection_count INTEGER NOT NULL DEFAULT 0,
            unlocked INTEGER NOT NULL DEFAULT 0,
            unlocked_date TEXT,
            last_visit_date TEXT
          );

          CREATE TABLE IF NOT EXISTS visit_history (
            id TEXT PRIMARY KEY,
            city_id TEXT NOT NULL,
            visited_at TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            accuracy REAL NOT NULL,
            FOREIGN KEY (city_id) REFERENCES city_progress(city_id) ON DELETE CASCADE
          );

          CREATE INDEX IF NOT EXISTS idx_visit_city
          ON visit_history(city_id);

          CREATE INDEX IF NOT EXISTS idx_visit_time
          ON visit_history(visited_at);

          CREATE TABLE IF NOT EXISTS app_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
          );

          PRAGMA user_version = 1;
        `)

        await persistDatabase()
      }

      dbInstance = db
      return db
    } catch (error) {
      console.error('Database initialization failed:', error)
      throw error
    } finally {
      initPromise = null
    }
  })()

  return initPromise
}

export function isDatabaseInitialized(): boolean {
  return dbInstance !== null
}

export async function ensureDatabase(): Promise<SQLiteDBConnection> {
  if (dbInstance) {
    const isOpen = await dbInstance.isDBOpen()
    if (isOpen.result) {
      return dbInstance
    }
  }
  return initializeDatabase()
}

export function getDatabase(): SQLiteDBConnection {
  if (!dbInstance) {
    throw new Error('Database has not been initialized. Call initializeDatabase() first.')
  }
  return dbInstance
}

export async function closeDatabase(): Promise<void> {
  if (dbInstance) {
    const isOpen = await dbInstance.isDBOpen()
    if (isOpen.result) {
      await persistDatabase()
      await dbInstance.close()
    }
    await sqlite.closeConnection(DB_NAME, false)
    dbInstance = null
    initPromise = null
  }
}
