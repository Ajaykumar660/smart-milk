import { paymentQueries } from '../db/queries'
import { generateId } from '../utils/calculations'
import { reportService } from './reportService'
import type { Payment } from '../types'

export const paymentService = {
  async getAll(): Promise<Payment[]> {
    return paymentQueries.getAll()
  },

  async getByCustomer(customerId: string): Promise<Payment[]> {
    return paymentQueries.getByCustomer(customerId)
  },

  async getByDate(date: string): Promise<Payment[]> {
    return paymentQueries.getByDate(date)
  },

  async add(data: Omit<Payment, 'id' | 'createdAt'>): Promise<Payment> {
    const payment: Payment = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
    }
    await paymentQueries.add(payment)
    await reportService.upsertMonthlySummary(payment.customerId, payment.date.slice(0, 7))
    return payment
  },

  async update(id: string, data: Partial<Payment>): Promise<Payment> {
    const existing = await paymentQueries.getById(id)
    if (!existing) throw new Error(`Payment ${id} not found`)
    const updated: Payment = { ...existing, ...data, id }
    await paymentQueries.update(updated)
    await reportService.upsertMonthlySummary(updated.customerId, updated.date.slice(0, 7))
    if (existing.date.slice(0, 7) !== updated.date.slice(0, 7)) {
      await reportService.upsertMonthlySummary(existing.customerId, existing.date.slice(0, 7))
    }
    return updated
  },

  async delete(id: string): Promise<void> {
    const existing = await paymentQueries.getById(id)
    await paymentQueries.delete(id)
    if (existing) {
      await reportService.upsertMonthlySummary(existing.customerId, existing.date.slice(0, 7))
    }
  },

  async getTotalPaidByCustomer(customerId: string): Promise<number> {
    const payments = await this.getByCustomer(customerId)
    return payments.reduce((sum, p) => sum + p.amount, 0)
  },
}
