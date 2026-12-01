import { dbAdd, dbGet, dbGetAll, dbPut, dbDelete, dbGetByField } from './database'
import { STORES } from './schema'
import type { Customer, DailyDelivery, Payment, MonthlySummary, AppSettings } from '../types'

// Customer queries
export const customerQueries = {
  getAll: () => dbGetAll<Customer>(STORES.CUSTOMERS),
  getById: (id: string) => dbGet<Customer>(STORES.CUSTOMERS, id),
  getActive: () => dbGetByField<Customer>(STORES.CUSTOMERS, 'isActive', true),
  add: (customer: Customer) => dbAdd<Customer>(STORES.CUSTOMERS, customer),
  update: (customer: Customer) => dbPut<Customer>(STORES.CUSTOMERS, customer),
  delete: (id: string) => dbDelete(STORES.CUSTOMERS, id),
}

// Delivery queries
export const deliveryQueries = {
  getAll: () => dbGetAll<DailyDelivery>(STORES.DAILY_DELIVERIES),
  getById: (id: string) => dbGet<DailyDelivery>(STORES.DAILY_DELIVERIES, id),
  getByCustomer: (customerId: string) => dbGetByField<DailyDelivery>(STORES.DAILY_DELIVERIES, 'customerId', customerId),
  getByDate: (date: string) => dbGetByField<DailyDelivery>(STORES.DAILY_DELIVERIES, 'date', date),
  add: (delivery: DailyDelivery) => dbAdd<DailyDelivery>(STORES.DAILY_DELIVERIES, delivery),
  update: (delivery: DailyDelivery) => dbPut<DailyDelivery>(STORES.DAILY_DELIVERIES, delivery),
  delete: (id: string) => dbDelete(STORES.DAILY_DELIVERIES, id),
}

// Payment queries
export const paymentQueries = {
  getAll: () => dbGetAll<Payment>(STORES.PAYMENTS),
  getById: (id: string) => dbGet<Payment>(STORES.PAYMENTS, id),
  getByCustomer: (customerId: string) => dbGetByField<Payment>(STORES.PAYMENTS, 'customerId', customerId),
  getByDate: (date: string) => dbGetByField<Payment>(STORES.PAYMENTS, 'date', date),
  add: (payment: Payment) => dbAdd<Payment>(STORES.PAYMENTS, payment),
  update: (payment: Payment) => dbPut<Payment>(STORES.PAYMENTS, payment),
  delete: (id: string) => dbDelete(STORES.PAYMENTS, id),
}

// Monthly summary queries
export const summaryQueries = {
  getAll: () => dbGetAll<MonthlySummary>(STORES.MONTHLY_SUMMARIES),
  getById: (id: string) => dbGet<MonthlySummary>(STORES.MONTHLY_SUMMARIES, id),
  getByCustomer: (customerId: string) => dbGetByField<MonthlySummary>(STORES.MONTHLY_SUMMARIES, 'customerId', customerId),
  getByMonth: (month: string) => dbGetByField<MonthlySummary>(STORES.MONTHLY_SUMMARIES, 'month', month),
  add: (summary: MonthlySummary) => dbAdd<MonthlySummary>(STORES.MONTHLY_SUMMARIES, summary),
  update: (summary: MonthlySummary) => dbPut<MonthlySummary>(STORES.MONTHLY_SUMMARIES, summary),
  delete: (id: string) => dbDelete(STORES.MONTHLY_SUMMARIES, id),
}

// Settings queries
export const settingsQueries = {
  get: (key: string) => dbGet<AppSettings>(STORES.APP_SETTINGS, key),
  getAll: () => dbGetAll<AppSettings>(STORES.APP_SETTINGS),
  set: (setting: AppSettings) => dbPut<AppSettings>(STORES.APP_SETTINGS, setting),
  delete: (key: string) => dbDelete(STORES.APP_SETTINGS, key),
}
