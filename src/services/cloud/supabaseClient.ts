import { createClient } from '@supabase/supabase-js'
import { STORES } from '../../db/schema'

let cachedClient: ReturnType<typeof createClient> | null = null
let cachedConfig: { url: string; anonKey: string } | null = null

async function readConfig(): Promise<{ url: string; anonKey: string } | null> {
  if (cachedConfig) return cachedConfig
  try {
    const raw = localStorage.getItem('milk_cloud_config')
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.url && parsed?.anonKey) {
      cachedConfig = parsed
      return parsed
    }
  } catch {
    // corrupt config, treat as not configured
  }
  return null
}

export async function saveCloudConfig(url: string, anonKey: string): Promise<void> {
  cachedConfig = { url: url.trim(), anonKey: anonKey.trim() }
  cachedClient = null
  localStorage.setItem('milk_cloud_config', JSON.stringify(cachedConfig))
}

export async function clearCloudConfig(): Promise<void> {
  cachedConfig = null
  cachedClient = null
  localStorage.removeItem('milk_cloud_config')
}

export async function isCloudConfigured(): Promise<boolean> {
  return (await readConfig()) !== null
}

export async function getSupabase() {
  const config = await readConfig()
  if (!config) throw new Error('Cloud not configured. Add your Supabase URL and anon key in Settings → Cloud.')
  if (!cachedClient) {
    cachedClient = createClient(config.url, config.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  }
  return cachedClient
}

export const SYNC_TABLES: Record<string, string> = {
  [STORES.CUSTOMERS]: 'customers',
  [STORES.DAILY_DELIVERIES]: 'daily_deliveries',
  [STORES.PAYMENTS]: 'payments',
  [STORES.MONTHLY_SUMMARIES]: 'monthly_summaries',
  [STORES.APP_SETTINGS]: 'app_settings',
}

export const SYNC_ALL_TABLES = Object.keys(SYNC_TABLES) as string[]
