import { customerQueries, deliveryQueries, paymentQueries, summaryQueries } from '../db/queries'
import { generateId, calculateDailyCost } from '../utils/calculations'
import type { Customer } from '../types'

export const customerService = {
  async getAll(): Promise<Customer[]> {
    const list = await customerQueries.getAll()
    return list.sort((a, b) => a.name.localeCompare(b.name))
  },

  async getActive(): Promise<Customer[]> {
    const list = await customerQueries.getActive()
    return list.sort((a, b) => a.name.localeCompare(b.name))
  },

  async getById(id: string): Promise<Customer | undefined> {
    return customerQueries.getById(id)
  },

  async add(data: Omit<Customer, 'id' | 'dailyCost' | 'createdAt' | 'updatedAt'>): Promise<Customer> {
    const now = new Date().toISOString()
    const customer: Customer = {
      ...data,
      id: generateId(),
      dailyCost: calculateDailyCost(data.dailyQuantity, data.pricePerLitre),
      createdAt: now,
      updatedAt: now,
    }
    await customerQueries.add(customer)
    return customer
  },

  async update(id: string, data: Partial<Customer>): Promise<Customer> {
    const existing = await customerQueries.getById(id)
    if (!existing) throw new Error(`Customer ${id} not found`)
    const updated: Customer = {
      ...existing,
      ...data,
      id,
      dailyCost: calculateDailyCost(
        data.dailyQuantity ?? existing.dailyQuantity,
        data.pricePerLitre ?? existing.pricePerLitre
      ),
      updatedAt: new Date().toISOString(),
    }
    await customerQueries.update(updated)
    return updated
  },

  async delete(id: string): Promise<void> {
    const [deliveries, payments, summaries] = await Promise.all([
      deliveryQueries.getByCustomer(id),
      paymentQueries.getByCustomer(id),
      summaryQueries.getByCustomer(id),
    ])
    await Promise.all([
      ...deliveries.map(d => deliveryQueries.delete(d.id)),
      ...payments.map(p => paymentQueries.delete(p.id)),
      ...summaries.map(s => summaryQueries.delete(s.id)),
    ])
    await customerQueries.delete(id)
  },

  async toggleActive(id: string): Promise<Customer> {
    const existing = await customerQueries.getById(id)
    if (!existing) throw new Error(`Customer ${id} not found`)
    return this.update(id, { isActive: !existing.isActive })
  },
}
