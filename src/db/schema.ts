export const DB_NAME = 'MilkBusinessDB'
export const SQLITE_DB_NAME = 'milk_business_db'
export const DB_VERSION = 1

export const STORES = {
  CUSTOMERS: 'customers',
  DAILY_DELIVERIES: 'daily_deliveries',
  PAYMENTS: 'payments',
  MONTHLY_SUMMARIES: 'monthly_summaries',
  APP_SETTINGS: 'app_settings',
  AI_MESSAGES: 'ai_messages',
} as const

export type StoreName = typeof STORES[keyof typeof STORES]

export const SQLITE_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  dailyQuantity REAL NOT NULL,
  pricePerLitre REAL NOT NULL,
  dailyCost REAL NOT NULL,
  joiningDate TEXT NOT NULL,
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_deliveries (
  id TEXT PRIMARY KEY NOT NULL,
  customerId TEXT NOT NULL,
  date TEXT NOT NULL,
  isPresent INTEGER NOT NULL DEFAULT 0,
  quantity REAL NOT NULL,
  pricePerLitre REAL NOT NULL,
  amount REAL NOT NULL,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  UNIQUE(customerId, date)
);

CREATE INDEX IF NOT EXISTS idx_deliveries_date ON daily_deliveries(date);
CREATE INDEX IF NOT EXISTS idx_deliveries_customer ON daily_deliveries(customerId);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY NOT NULL,
  customerId TEXT NOT NULL,
  date TEXT NOT NULL,
  amount REAL NOT NULL,
  method TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  createdAt TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customerId);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(date);

CREATE TABLE IF NOT EXISTS monthly_summaries (
  id TEXT PRIMARY KEY NOT NULL,
  customerId TEXT NOT NULL,
  month TEXT NOT NULL,
  totalDeliveryDays INTEGER NOT NULL DEFAULT 0,
  totalAbsentDays INTEGER NOT NULL DEFAULT 0,
  totalLitres REAL NOT NULL DEFAULT 0,
  totalDeliveryAmount REAL NOT NULL DEFAULT 0,
  totalPaid REAL NOT NULL DEFAULT 0,
  pendingBalance REAL NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  UNIQUE(customerId, month)
);

CREATE INDEX IF NOT EXISTS idx_summaries_month ON monthly_summaries(month);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_messages (
  id TEXT PRIMARY KEY NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  timestamp TEXT NOT NULL
);
`
