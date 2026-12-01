import type { StoreName } from './schema'

export interface DatabaseAdapter {
  readonly engine: 'indexeddb' | 'sqlite'
  init(): Promise<void>
  add<T>(storeName: StoreName, data: T): Promise<string>
  get<T>(storeName: StoreName, id: string): Promise<T | undefined>
  getAll<T>(storeName: StoreName): Promise<T[]>
  put<T>(storeName: StoreName, data: T): Promise<void>
  delete(storeName: StoreName, id: string): Promise<void>
  getByField<T>(storeName: StoreName, field: string, value: string | number | boolean): Promise<T[]>
  clear(storeName: StoreName): Promise<void>
  exportAll(): Promise<Record<string, any[]>>
  importAll(data: Record<string, any[]>): Promise<void>
}
