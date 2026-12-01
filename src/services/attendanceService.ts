import { deliveryQueries, customerQueries } from '../db/queries'
import { calculateDailyCost } from '../utils/calculations'
import { reportService } from './reportService'
import type { DailyDelivery } from '../types'

// Deterministic ID per customer+date prevents duplicate entries even under concurrent clicks
export function makeDeliveryId(customerId: string, date: string): string {
  return `${customerId}__${date}`
}

export const attendanceService = {
  async getAll(): Promise<DailyDelivery[]> {
    return deliveryQueries.getAll()
  },

  async getByDate(date: string): Promise<DailyDelivery[]> {
    return deliveryQueries.getByDate(date)
  },

  async getByCustomer(customerId: string): Promise<DailyDelivery[]> {
    return deliveryQueries.getByCustomer(customerId)
  },

  async markAttendance(
    customerId: string,
    date: string,
    isPresent: boolean,
    customQuantity?: number,
    customPrice?: number
  ): Promise<DailyDelivery> {
    const customer = await customerQueries.getById(customerId)
    if (!customer) throw new Error(`Customer ${customerId} not found`)

    const existingList = (await deliveryQueries.getByDate(date)).filter(
      d => d.customerId === customerId
    )
    const existing = existingList[0]

    const effectivePrice = customPrice ?? existing?.pricePerLitre ?? customer.pricePerLitre
    const effectiveQty = isPresent
      ? (customQuantity ?? (existing && existing.quantity > 0 ? existing.quantity : customer.dailyQuantity))
      : 0
    const amount = isPresent ? calculateDailyCost(effectiveQty, effectivePrice) : 0
    const now = new Date().toISOString()

    // Clean up any legacy duplicates if they ever existed
    if (existingList.length > 1) {
      await Promise.all(existingList.slice(1).map(dup => deliveryQueries.delete(dup.id)))
    }

    let saved: DailyDelivery
    if (existing) {
      saved = {
        ...existing,
        isPresent,
        quantity: effectiveQty,
        pricePerLitre: effectivePrice,
        amount,
        updatedAt: now,
      }
      await deliveryQueries.update(saved)
    } else {
      saved = {
        id: makeDeliveryId(customerId, date),
        customerId,
        date,
        isPresent,
        quantity: effectiveQty,
        pricePerLitre: effectivePrice,
        amount,
        createdAt: now,
        updatedAt: now,
      }
      await deliveryQueries.update(saved) // put is idempotent for deterministic ID
    }

    // Keep Monthly_Summaries table up to date automatically
    await reportService.upsertMonthlySummary(customerId, date.slice(0, 7))
    return saved
  },

  async updateDelivery(id: string, updates: Partial<DailyDelivery>): Promise<DailyDelivery> {
    const existing = await deliveryQueries.getById(id)
    if (!existing) throw new Error(`Delivery ${id} not found`)
    const isPresent = updates.isPresent ?? existing.isPresent
    const quantity = isPresent ? (updates.quantity ?? existing.quantity) : 0
    const pricePerLitre = updates.pricePerLitre ?? existing.pricePerLitre
    const amount = isPresent ? calculateDailyCost(quantity, pricePerLitre) : 0
    const updated: DailyDelivery = {
      ...existing,
      ...updates,
      id,
      isPresent,
      quantity,
      pricePerLitre,
      amount,
      updatedAt: new Date().toISOString(),
    }
    await deliveryQueries.update(updated)
    await reportService.upsertMonthlySummary(updated.customerId, updated.date.slice(0, 7))
    return updated
  },

  async deleteDelivery(id: string): Promise<void> {
    const existing = await deliveryQueries.getById(id)
    await deliveryQueries.delete(id)
    if (existing) {
      await reportService.upsertMonthlySummary(existing.customerId, existing.date.slice(0, 7))
    }
  },

  async bulkMarkPresent(date: string): Promise<void> {
    const customers = await customerQueries.getActive()
    for (const c of customers) {
      await this.markAttendance(c.id, date, true)
    }
  },

  async bulkMarkAbsent(date: string): Promise<void> {
    const customers = await customerQueries.getActive()
    for (const c of customers) {
      await this.markAttendance(c.id, date, false)
    }
  },
}
