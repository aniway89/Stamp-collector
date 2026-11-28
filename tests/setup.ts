import { vi } from 'vitest'
import initSqlJs from 'sql.js'

let SQLInstance: any = null
let dbData: Uint8Array | null = null
let currentDb: any = null
let dbIsOpen = false

class TestSQLiteDBConnection {
  async isDBOpen() {
    return { result: dbIsOpen }
  }

  async open() {
    if (!SQLInstance) {
      SQLInstance = await initSqlJs()
    }
    if (!currentDb) {
      if (dbData) {
        currentDb = new SQLInstance.Database(dbData)
      } else {
        currentDb = new SQLInstance.Database()
      }
    }
    dbIsOpen = true
  }

  async close() {
    if (currentDb) {
      dbData = currentDb.export()
    }
    dbIsOpen = false
  }

  async execute(sql: string) {
    if (!currentDb || !dbIsOpen) await this.open()
    currentDb.exec(sql)
    return { changes: { changes: 0 } }
  }

  async run(sql: string, values?: any[]) {
    if (!currentDb || !dbIsOpen) await this.open()
    currentDb.run(sql, values || [])
    return { changes: { changes: currentDb.getRowsModified() } }
  }

  async query(sql: string, values?: any[]) {
    if (!currentDb || !dbIsOpen) await this.open()
    const stmt = currentDb.prepare(sql)
    if (values && values.length > 0) {
      stmt.bind(values)
    }
    const results: any[] = []
    while (stmt.step()) {
      results.push(stmt.getAsObject())
    }
    stmt.free()
    return { values: results }
  }
}

const mockConnection = new TestSQLiteDBConnection()

vi.mock('@capacitor-community/sqlite', () => {
  return {
    CapacitorSQLite: {},
    SQLiteConnection: class {
      async checkConnectionsConsistency() {
        return { result: true }
      }
      async isConnection(_dbName: string, _readonly?: boolean) {
        return { result: dbIsOpen }
      }
      async retrieveConnection(_dbName: string, _readonly?: boolean) {
        return mockConnection
      }
      async createConnection(
        _dbName: string,
        _encrypted?: boolean,
        _mode?: string,
        _version?: number,
        _readonly?: boolean
      ) {
        return mockConnection
      }
      async saveToStore(_dbName: string) {
        if (currentDb) {
          dbData = currentDb.export()
        }
      }
      async closeConnection(_dbName: string, _readonly?: boolean) {
        if (currentDb) {
          dbData = currentDb.export()
        }
        dbIsOpen = false
      }
      async initWebStore() {}
    },
    SQLiteDBConnection: TestSQLiteDBConnection
  }
})
