import { getSupabase, SYNC_TABLES } from './supabaseClient'
import { getCurrentUser } from './authService'
import { dbGet, dbGetAll, dbPut } from '../../db/database'
import { STORES, type StoreName } from '../../db/schema'

export interface SyncResult {
  pushed: number
  pulled: number
  errors: string[]
}


// Last successful sync per table, stored locally so push/pull can be incremental later.
const LAST_SYNC_KEY = 'milk_last_sync'
const FULL_SYNC_TABLES = [
  STORES.CUSTOMERS,
  STORES.DAILY_DELIVERIES,
  STORES.PAYMENTS,
  STORES.MONTHLY_SUMMARIES,
  STORES.APP_SETTINGS,
] as string[]

function lastSyncMap(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(LAST_SYNC_KEY) || '{}')
  } catch {
    return {}
  }
}

function setLastSync(table: string, iso: string) {
  const map = lastSyncMap()
  map[table] = iso
  localStorage.setItem(LAST_SYNC_KEY, JSON.stringify(map))
}

export function getLastSyncTimes(): Record<string, string> {
  return lastSyncMap()
}

function toIso(value: unknown): string {
  if (typeof value === 'string' && value) return value
  return ''
}

function rowTimestamp(row: Record<string, unknown>): string {
  return toIso(row.updatedAt) || toIso(row.updated_at) || toIso(row.createdAt) || toIso(row.created_at) || ''
}

function mapRowToCloud(store: string, row: Record<string, unknown>, userId: string): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row, owner_id: userId }
  if ('updatedAt' in row) out.updated_at = row.updatedAt
  if ('createdAt' in row) out.created_at = row.createdAt
  if (store === STORES.APP_SETTINGS) {
    // app_settings rows have key/value; the primary key column in cloud is key, not id
    out.key = row.key
    delete out.updatedAt
  }
  return out
}

function mapRowFromCloud(store: string, row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row }
  delete out.owner_id
  if ('updated_at' in row) out.updatedAt = row.updated_at
  if ('created_at' in row) out.created_at = row.createdAt
  if (store === STORES.APP_SETTINGS) {
    out.updatedAt = row.updated_at ?? new Date().toISOString()
  }
  return out
}

async function pushTable(store: StoreName, table: string, userId: string, errors: string[]): Promise<number> {
  const localRows = (await dbGetAll<Record<string, unknown>>(store)) as Record<string, unknown>[]
  if (localRows.length === 0) return 0
  const supabase = await getSupabase()
  const payload: Record<string, unknown>[] = localRows.map(r => mapRowToCloud(store, r, userId))
  const { error } = await supabase.from(table).upsert(payload as any, { onConflict: 'id' })
  if (error) {
    errors.push(`${table} push: ${error.message}`)
    return 0
  }
  return payload.length
}

async function pullTable(store: StoreName, table: string, userId: string, errors: string[]): Promise<number> {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from(table)
    .select('*')
    .eq('owner_id', userId)
  if (error) {
    errors.push(`${table} pull: ${error.message}`)
    return 0
  }
  if (!data || data.length === 0) return 0
  for (const remote of data as Record<string, unknown>[]) {
    const local = await dbGet<Record<string, unknown>>(store, String(remote.id))
    if (!local) {
      await dbPut(store, mapRowFromCloud(store, remote))
      continue
    }
    // Last-write-wins by updatedAt
    if (rowTimestamp(remote) > rowTimestamp(local)) {
      await dbPut(store, mapRowFromCloud(store, remote))
    }
  }
  return data.length
}

export async function syncAll(): Promise<SyncResult> {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not signed in.')
  const errors: string[] = []
  let pushed = 0
  let pulled = 0
  const now = new Date().toISOString()

  for (const store of FULL_SYNC_TABLES) {
    const table = SYNC_TABLES[store]
    if (!table) continue
    pushed += await pushTable(store as StoreName, table, user.id, errors)
    pulled += await pullTable(store as StoreName, table, user.id, errors)
    setLastSync(store as string, now)
  }

  return { pushed, pulled, errors }
}

export async function pullAll(): Promise<SyncResult> {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not signed in.')
  const errors: string[] = []
  let pulled = 0
  const now = new Date().toISOString()

  for (const store of FULL_SYNC_TABLES) {
    const table = SYNC_TABLES[store]
    if (!table) continue
    pulled += await pullTable(store as StoreName, table, user.id, errors)
    setLastSync(store as string, now)
  }

  return { pushed: 0, pulled, errors }
}

export async function pushAll(): Promise<SyncResult> {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not signed in.')
  const errors: string[] = []
  let pushed = 0
  const now = new Date().toISOString()

  for (const store of FULL_SYNC_TABLES) {
    const table = SYNC_TABLES[store]
    if (!table) continue
    pushed += await pushTable(store as StoreName, table, user.id, errors)
    setLastSync(store as string, now)
  }

  return { pushed, pulled: 0, errors }
}

// Auto-sync: pull+push when the app comes online, if a user is signed in.
let autoSyncBound = false

export function bindAutoSync(): void {
  if (autoSyncBound || typeof window === 'undefined') return
  autoSyncBound = true
  window.addEventListener('online', () => {
    getCurrentUser()
      .then(u => { if (u) return syncAll() })
      .catch(() => { /* offline or not configured; ignore */ })
  })
}
