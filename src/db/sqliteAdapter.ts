import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite'
import type { SQLiteDBConnection } from '@capacitor-community/sqlite'
import { SQLITE_DB_NAME, SQLITE_SCHEMA_SQL, STORES } from './schema'
import type { StoreName } from './schema'
import type { DatabaseAdapter } from './adapter'

const TABLE_COLUMNS: Record<StoreName, string[]> = {
  [STORES.CUSTOMERS]: ['id', 'name', 'mobile', 'address', 'dailyQuantity', 'pricePerLitre', 'dailyCost', 'joiningDate', 'isActive', 'createdAt', 'updatedAt'],
  [STORES.DAILY_DELIVERIES]: ['id', 'customerId', 'date', 'isPresent', 'quantity', 'pricePerLitre', 'amount', 'createdAt', 'updatedAt'],
  [STORES.PAYMENTS]: ['id', 'customerId', 'date', 'amount', 'method', 'note', 'createdAt'],
  [STORES.MONTHLY_SUMMARIES]: ['id', 'customerId', 'month', 'totalDeliveryDays', 'totalAbsentDays', 'totalLitres', 'totalDeliveryAmount', 'totalPaid', 'pendingBalance', 'createdAt', 'updatedAt'],
  [STORES.APP_SETTINGS]: ['key', 'value', 'updatedAt'],
  [STORES.AI_MESSAGES]: ['id', 'role', 'content', 'timestamp'],
}

function getKeyColumn(storeName: StoreName): string {
  return storeName === STORES.APP_SETTINGS ? 'key' : 'id'
}

function toSqlValue(col: string, val: unknown): string | number {
  if (col === 'isActive' || col === 'isPresent') return val ? 1 : 0
  if (val === undefined || val === null) return ''
  return val as string | number
}

function fromSqlRow<T>(storeName: StoreName, row: Record<string, any>): T {
  const copy = { ...row }
  if (storeName === STORES.CUSTOMERS && 'isActive' in copy) {
    copy.isActive = Boolean(copy.isActive)
  }
  if (storeName === STORES.DAILY_DELIVERIES && 'isPresent' in copy) {
    copy.isPresent = Boolean(copy.isPresent)
  }
  return copy as T
}

export class SqliteAdapter implements DatabaseAdapter {
  readonly engine = 'sqlite' as const
  private sqlite = new SQLiteConnection(CapacitorSQLite)
  private db: SQLiteDBConnection | null = null

  async init(): Promise<void> {
    if (this.db) return
    const ret = await this.sqlite.checkConnectionsConsistency()
    const isConn = (await this.sqlite.isConnection(SQLITE_DB_NAME, false)).result
    if (ret.result && isConn) {
      this.db = await this.sqlite.retrieveConnection(SQLITE_DB_NAME, false)
    } else {
      this.db = await this.sqlite.createConnection(SQLITE_DB_NAME, false, 'no-encryption', 1, false)
    }
    await this.db.open()
    await this.db.execute(SQLITE_SCHEMA_SQL)
  }

  private async ensureDb(): Promise<SQLiteDBConnection> {
    if (!this.db) await this.init()
    return this.db!
  }

  async add<T>(storeName: StoreName, data: T): Promise<string> {
    const db = await this.ensureDb()
    const cols = TABLE_COLUMNS[storeName]
    const placeholders = cols.map(() => '?').join(', ')
    const values = cols.map(c => toSqlValue(c, (data as any)[c]))
    await db.run(`INSERT INTO ${storeName} (${cols.join(', ')}) VALUES (${placeholders})`, values)
    const keyCol = getKeyColumn(storeName)
    return String((data as any)[keyCol] ?? '')
  }

  async get<T>(storeName: StoreName, id: string): Promise<T | undefined> {
    const db = await this.ensureDb()
    const keyCol = getKeyColumn(storeName)
    const res = await db.query(`SELECT * FROM ${storeName} WHERE ${keyCol} = ? LIMIT 1`, [id])
    const row = res.values?.[0]
    return row ? fromSqlRow<T>(storeName, row) : undefined
  }

  async getAll<T>(storeName: StoreName): Promise<T[]> {
    const db = await this.ensureDb()
    const res = await db.query(`SELECT * FROM ${storeName}`)
    return (res.values ?? []).map(row => fromSqlRow<T>(storeName, row))
  }

  async put<T>(storeName: StoreName, data: T): Promise<void> {
    const db = await this.ensureDb()
    const cols = TABLE_COLUMNS[storeName]
    const placeholders = cols.map(() => '?').join(', ')
    const values = cols.map(c => toSqlValue(c, (data as any)[c]))
    await db.run(`INSERT OR REPLACE INTO ${storeName} (${cols.join(', ')}) VALUES (${placeholders})`, values)
  }

  async delete(storeName: StoreName, id: string): Promise<void> {
    const db = await this.ensureDb()
    const keyCol = getKeyColumn(storeName)
    await db.run(`DELETE FROM ${storeName} WHERE ${keyCol} = ?`, [id])
  }

  async getByField<T>(storeName: StoreName, field: string, value: string | number | boolean): Promise<T[]> {
    const db = await this.ensureDb()
    const cols = TABLE_COLUMNS[storeName]
    if (!cols.includes(field)) return []
    const sqlVal = toSqlValue(field, value)
    const res = await db.query(`SELECT * FROM ${storeName} WHERE ${field} = ?`, [sqlVal])
    return (res.values ?? []).map(row => fromSqlRow<T>(storeName, row))
  }

  async clear(storeName: StoreName): Promise<void> {
    const db = await this.ensureDb()
    await db.execute(`DELETE FROM ${storeName};`)
  }

  async exportAll(): Promise<Record<string, any[]>> {
    const result: Record<string, any[]> = {}
    for (const storeName of Object.values(STORES)) {
      result[storeName] = await this.getAll(storeName)
    }
    return result
  }

  async importAll(data: Record<string, any[]>): Promise<void> {
    for (const storeName of Object.values(STORES)) {
      const records = data[storeName]
      if (Array.isArray(records)) {
        await this.clear(storeName)
        for (const record of records) {
          await this.put(storeName, record)
        }
      }
    }
  }
}
