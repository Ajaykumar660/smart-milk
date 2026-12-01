import { Capacitor } from '@capacitor/core'
import type { DatabaseAdapter } from './adapter'
import { IndexedDbAdapter } from './indexedDbAdapter'
import { SqliteAdapter } from './sqliteAdapter'
import type { StoreName } from './schema'

let activeAdapter: DatabaseAdapter | null = null
let initPromise: Promise<DatabaseAdapter> | null = null

function createDefaultAdapter(): DatabaseAdapter {
  try {
    if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
      return new SqliteAdapter()
    }
  } catch {
    // Fallback to IndexedDB in non-Capacitor or test environments
  }
  return new IndexedDbAdapter()
}

export function setDatabaseAdapter(adapter: DatabaseAdapter): void {
  activeAdapter = adapter
  initPromise = adapter.init().then(() => adapter)
}

export async function getAdapter(): Promise<DatabaseAdapter> {
  if (!activeAdapter) {
    activeAdapter = createDefaultAdapter()
  }
  if (!initPromise) {
    initPromise = activeAdapter.init().then(() => activeAdapter!)
  }
  return initPromise
}

export function getDatabaseEngine(): 'indexeddb' | 'sqlite' {
  if (activeAdapter) return activeAdapter.engine
  try {
    if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) return 'sqlite'
  } catch {
    // ignore
  }
  return 'indexeddb'
}

export async function initDatabase(): Promise<void> {
  await getAdapter()
}

export async function dbAdd<T>(storeName: StoreName, data: T): Promise<string> {
  const adapter = await getAdapter()
  return adapter.add<T>(storeName, data)
}

export async function dbGet<T>(storeName: StoreName, id: string): Promise<T | undefined> {
  const adapter = await getAdapter()
  return adapter.get<T>(storeName, id)
}

export async function dbGetAll<T>(storeName: StoreName): Promise<T[]> {
  const adapter = await getAdapter()
  return adapter.getAll<T>(storeName)
}

export async function dbPut<T>(storeName: StoreName, data: T): Promise<void> {
  const adapter = await getAdapter()
  return adapter.put<T>(storeName, data)
}

export async function dbDelete(storeName: StoreName, id: string): Promise<void> {
  const adapter = await getAdapter()
  return adapter.delete(storeName, id)
}

export async function dbGetByField<T>(
  storeName: StoreName,
  field: string,
  value: string | number | boolean
): Promise<T[]> {
  const adapter = await getAdapter()
  return adapter.getByField<T>(storeName, field, value)
}

export async function dbClear(storeName: StoreName): Promise<void> {
  const adapter = await getAdapter()
  return adapter.clear(storeName)
}

export async function exportDatabase(): Promise<Record<string, any[]>> {
  const adapter = await getAdapter()
  return adapter.exportAll()
}

export async function importDatabase(data: Record<string, any[]>): Promise<void> {
  const adapter = await getAdapter()
  return adapter.importAll(data)
}
