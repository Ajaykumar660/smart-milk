import { openDB } from 'idb'
import type { IDBPDatabase, DBSchema } from 'idb'
import { DB_NAME, DB_VERSION, STORES } from './schema'
import type { StoreName } from './schema'
import type { DatabaseAdapter } from './adapter'
import type { Customer, DailyDelivery, Payment, MonthlySummary, AppSettings, AIMessage } from '../types'

interface MilkDBSchema extends DBSchema {
  customers: { key: string; value: Customer; indexes: { 'by-name': string } }
  daily_deliveries: { key: string; value: DailyDelivery; indexes: { 'by-customer': string; 'by-date': string } }
  payments: { key: string; value: Payment; indexes: { 'by-customer': string; 'by-date': string } }
  monthly_summaries: { key: string; value: MonthlySummary; indexes: { 'by-customer': string; 'by-month': string } }
  app_settings: { key: string; value: AppSettings }
  ai_messages: { key: string; value: AIMessage; indexes: { 'by-timestamp': string } }
}

const INDEX_MAP: Partial<Record<StoreName, Record<string, string>>> = {
  [STORES.CUSTOMERS]: { name: 'by-name' },
  [STORES.DAILY_DELIVERIES]: { customerId: 'by-customer', date: 'by-date' },
  [STORES.PAYMENTS]: { customerId: 'by-customer', date: 'by-date' },
  [STORES.MONTHLY_SUMMARIES]: { customerId: 'by-customer', month: 'by-month' },
  [STORES.AI_MESSAGES]: { timestamp: 'by-timestamp' },
}

export class IndexedDbAdapter implements DatabaseAdapter {
  readonly engine = 'indexeddb' as const
  private dbInstance: IDBPDatabase<MilkDBSchema> | null = null

  async init(): Promise<void> {
    await this.getDB()
  }

  private async getDB(): Promise<IDBPDatabase<MilkDBSchema>> {
    if (this.dbInstance) return this.dbInstance

    this.dbInstance = await openDB<MilkDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORES.CUSTOMERS)) {
          const s = db.createObjectStore(STORES.CUSTOMERS, { keyPath: 'id' })
          s.createIndex('by-name', 'name')
        }
        if (!db.objectStoreNames.contains(STORES.DAILY_DELIVERIES)) {
          const s = db.createObjectStore(STORES.DAILY_DELIVERIES, { keyPath: 'id' })
          s.createIndex('by-customer', 'customerId')
          s.createIndex('by-date', 'date')
        }
        if (!db.objectStoreNames.contains(STORES.PAYMENTS)) {
          const s = db.createObjectStore(STORES.PAYMENTS, { keyPath: 'id' })
          s.createIndex('by-customer', 'customerId')
          s.createIndex('by-date', 'date')
        }
        if (!db.objectStoreNames.contains(STORES.MONTHLY_SUMMARIES)) {
          const s = db.createObjectStore(STORES.MONTHLY_SUMMARIES, { keyPath: 'id' })
          s.createIndex('by-customer', 'customerId')
          s.createIndex('by-month', 'month')
        }
        if (!db.objectStoreNames.contains(STORES.APP_SETTINGS)) {
          db.createObjectStore(STORES.APP_SETTINGS, { keyPath: 'key' })
        }
        if (!db.objectStoreNames.contains(STORES.AI_MESSAGES)) {
          const s = db.createObjectStore(STORES.AI_MESSAGES, { keyPath: 'id' })
          s.createIndex('by-timestamp', 'timestamp')
        }
      },
    })

    return this.dbInstance
  }

  async add<T>(storeName: StoreName, data: T): Promise<string> {
    const db = await this.getDB()
    const tx = db.transaction(storeName as any, 'readwrite')
    await tx.store.add(data as any)
    await tx.done
    return (data as any).id ?? (data as any).key ?? ''
  }

  async get<T>(storeName: StoreName, id: string): Promise<T | undefined> {
    const db = await this.getDB()
    return db.get(storeName as any, id) as Promise<T | undefined>
  }

  async getAll<T>(storeName: StoreName): Promise<T[]> {
    const db = await this.getDB()
    return db.getAll(storeName as any) as Promise<T[]>
  }

  async put<T>(storeName: StoreName, data: T): Promise<void> {
    const db = await this.getDB()
    await db.put(storeName as any, data as any)
  }

  async delete(storeName: StoreName, id: string): Promise<void> {
    const db = await this.getDB()
    await db.delete(storeName as any, id)
  }

  async getByField<T>(storeName: StoreName, field: string, value: string | number | boolean): Promise<T[]> {
    const db = await this.getDB()
    const indexName = INDEX_MAP[storeName]?.[field]
    // IndexedDB keys cannot be booleans; fallback to filtering getAll
    if (indexName && typeof value !== 'boolean') {
      return db.getAllFromIndex(storeName as any, indexName as never, value as never) as Promise<T[]>
    }
    const all = await this.getAll<T>(storeName)
    return all.filter((item: any) => item[field] === value)
  }

  async clear(storeName: StoreName): Promise<void> {
    const db = await this.getDB()
    await db.clear(storeName as any)
  }

  async exportAll(): Promise<Record<string, any[]>> {
    const db = await this.getDB()
    const result: Record<string, any[]> = {}
    for (const storeName of Array.from(db.objectStoreNames)) {
      result[storeName] = await db.getAll(storeName as any)
    }
    return result
  }

  async importAll(data: Record<string, any[]>): Promise<void> {
    const db = await this.getDB()
    const storeNames = Array.from(db.objectStoreNames)
    for (const [storeName, records] of Object.entries(data)) {
      if (storeNames.includes(storeName as any) && Array.isArray(records)) {
        const tx = db.transaction(storeName as any, 'readwrite')
        await tx.store.clear()
        for (const record of records) {
          await tx.store.put(record as never)
        }
        await tx.done
      }
    }
  }

  resetConnection(): void {
    if (this.dbInstance) {
      this.dbInstance.close()
      this.dbInstance = null
    }
  }
}
