import { deliveryQueries, paymentQueries, customerQueries, summaryQueries } from '../db/queries'
import { calculatePendingBalance, getCurrentDate, getCurrentMonth } from '../utils/calculations'
import type { MonthlySummary } from '../types'

function formatLocalDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const reportService = {
  async getDashboardStats() {
    const today = getCurrentDate()
    const month = getCurrentMonth()

    const [customers, todayDeliveries, allDeliveries, allPayments] = await Promise.all([
      customerQueries.getAll(),
      deliveryQueries.getByDate(today),
      deliveryQueries.getAll(),
      paymentQueries.getAll(),
    ])

    const activeCustomers = customers.filter(c => c.isActive)
    const todayPresent = todayDeliveries.filter(d => d.isPresent).length
    const todayAbsent = todayDeliveries.filter(d => !d.isPresent).length
    const todayMilkDelivered = todayDeliveries.filter(d => d.isPresent).reduce((s, d) => s + d.quantity, 0)
    const todayIncome = todayDeliveries.filter(d => d.isPresent).reduce((s, d) => s + d.amount, 0)

    const thisMonthDeliveries = allDeliveries.filter(d => d.date.startsWith(month) && d.isPresent)
    const monthlyIncome = thisMonthDeliveries.reduce((s, d) => s + d.amount, 0)

    // Strictly count actual payments received (never unpaid deliveries)
    const totalPaymentsReceived = allPayments.reduce((s, p) => s + p.amount, 0)
    const totalDeliveryChargesAllTime = allDeliveries.filter(d => d.isPresent).reduce((s, d) => s + d.amount, 0)
    const pendingPayments = Math.max(0, calculatePendingBalance(totalDeliveryChargesAllTime, totalPaymentsReceived))

    return {
      totalCustomers: customers.length,
      activeCustomers: activeCustomers.length,
      todayPresent,
      todayAbsent,
      todayMilkDelivered,
      todayIncome,
      monthlyIncome,
      totalPaymentsReceived,
      pendingPayments,
    }
  },

  async getCustomerOverallBalance(customerId: string) {
    const [deliveries, payments] = await Promise.all([
      deliveryQueries.getByCustomer(customerId),
      paymentQueries.getByCustomer(customerId),
    ])
    const presentDays = deliveries.filter(d => d.isPresent)
    const totalDeliveredAmount = presentDays.reduce((s, d) => s + d.amount, 0)
    const totalPaid = payments.reduce((s, p) => s + p.amount, 0)
    const pendingBalance = Math.max(0, calculatePendingBalance(totalDeliveredAmount, totalPaid))
    return { totalDeliveredAmount, totalPaid, pendingBalance }
  },

  async getAllCustomerBalancesMap(): Promise<Map<string, { totalDeliveredAmount: number; totalPaid: number; pendingBalance: number }>> {
    const [allDeliveries, allPayments] = await Promise.all([
      deliveryQueries.getAll(),
      paymentQueries.getAll(),
    ])
    const deliveredMap = new Map<string, number>()
    const paidMap = new Map<string, number>()
    for (const d of allDeliveries) {
      if (d.isPresent) {
        deliveredMap.set(d.customerId, (deliveredMap.get(d.customerId) ?? 0) + d.amount)
      }
    }
    for (const p of allPayments) {
      paidMap.set(p.customerId, (paidMap.get(p.customerId) ?? 0) + p.amount)
    }
    const result = new Map<string, { totalDeliveredAmount: number; totalPaid: number; pendingBalance: number }>()
    const customerIds = new Set([...deliveredMap.keys(), ...paidMap.keys()])
    for (const cid of customerIds) {
      const totalDeliveredAmount = deliveredMap.get(cid) ?? 0
      const totalPaid = paidMap.get(cid) ?? 0
      result.set(cid, {
        totalDeliveredAmount,
        totalPaid,
        pendingBalance: Math.max(0, calculatePendingBalance(totalDeliveredAmount, totalPaid)),
      })
    }
    return result
  },

  async getCustomerSummary(customerId: string, month?: string) {
    const m = month || getCurrentMonth()
    const [deliveries, payments] = await Promise.all([
      deliveryQueries.getByCustomer(customerId),
      paymentQueries.getByCustomer(customerId),
    ])
    const monthDeliveries = deliveries.filter(d => d.date.startsWith(m))
    const monthPayments = payments.filter(p => p.date.startsWith(m))
    const presentDays = monthDeliveries.filter(d => d.isPresent)
    const totalDeliveryDays = presentDays.length
    const totalAbsentDays = monthDeliveries.filter(d => !d.isPresent).length
    const totalLitres = Math.round(presentDays.reduce((s, d) => s + d.quantity, 0) * 100) / 100
    const totalDeliveryAmount = Math.round(presentDays.reduce((s, d) => s + d.amount, 0) * 100) / 100
    const totalPaid = Math.round(monthPayments.reduce((s, p) => s + p.amount, 0) * 100) / 100
    const pendingBalance = Math.max(0, calculatePendingBalance(totalDeliveryAmount, totalPaid))

    // Overall cumulative balance across all months
    const allDelivered = deliveries.filter(d => d.isPresent).reduce((s, d) => s + d.amount, 0)
    const allPaid = payments.reduce((s, p) => s + p.amount, 0)
    const overallPending = Math.max(0, calculatePendingBalance(allDelivered, allPaid))

    return {
      totalDeliveryDays,
      totalAbsentDays,
      totalLitres,
      totalDeliveryAmount,
      totalPaid,
      pendingBalance,
      overallPending,
    }
  },

  async upsertMonthlySummary(customerId: string, month: string): Promise<MonthlySummary> {
    const stats = await this.getCustomerSummary(customerId, month)
    const id = `${customerId}__${month}`
    const existing = await summaryQueries.getById(id)
    const now = new Date().toISOString()
    const summary: MonthlySummary = {
      id,
      customerId,
      month,
      totalDeliveryDays: stats.totalDeliveryDays,
      totalAbsentDays: stats.totalAbsentDays,
      totalLitres: stats.totalLitres,
      totalDeliveryAmount: stats.totalDeliveryAmount,
      totalPaid: stats.totalPaid,
      pendingBalance: stats.pendingBalance,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }
    await summaryQueries.update(summary)
    return summary
  },

  async getDailyChartData(days = 7) {
    const allDeliveries = await deliveryQueries.getAll()
    const byDate = new Map<string, typeof allDeliveries>()
    for (const d of allDeliveries) {
      if (!byDate.has(d.date)) byDate.set(d.date, [])
      byDate.get(d.date)!.push(d)
    }
    const result = []
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateStr = formatLocalDate(d)
      const present = (byDate.get(dateStr) ?? []).filter(x => x.isPresent)
      result.push({
        date: dateStr,
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        litres: present.reduce((s, x) => s + x.quantity, 0),
        income: present.reduce((s, x) => s + x.amount, 0),
        customers: present.length,
      })
    }
    return result
  },

  async getMonthlyChartData(months = 6) {
    const [allDeliveries, allPayments] = await Promise.all([
      deliveryQueries.getAll(),
      paymentQueries.getAll(),
    ])
    const result = []
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(1)
      d.setMonth(d.getMonth() - i)
      const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const monthD = allDeliveries.filter(x => x.date.startsWith(month) && x.isPresent)
      const monthP = allPayments.filter(p => p.date.startsWith(month))
      result.push({
        month,
        label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        income: monthD.reduce((s, x) => s + x.amount, 0),
        received: monthP.reduce((s, p) => s + p.amount, 0),
        litres: monthD.reduce((s, x) => s + x.quantity, 0),
      })
    }
    return result
  },

  async getCustomerPaymentChartData(limit = 6) {
    const [customers, balances] = await Promise.all([
      customerQueries.getAll(),
      this.getAllCustomerBalancesMap(),
    ])
    return customers
      .map(c => {
        const b = balances.get(c.id) ?? { totalDeliveredAmount: 0, totalPaid: 0, pendingBalance: 0 }
        return {
          name: c.name.length > 10 ? c.name.slice(0, 10) + '…' : c.name,
          fullName: c.name,
          paid: b.totalPaid,
          pending: b.pendingBalance,
          billed: b.totalDeliveredAmount,
        }
      })
      .filter(x => x.billed > 0 || x.paid > 0)
      .sort((a, b) => (b.paid + b.pending) - (a.paid + a.pending))
      .slice(0, limit)
  },

  async getPendingCustomers() {
    const [customers, allDeliveries, allPayments] = await Promise.all([
      customerQueries.getAll(),
      deliveryQueries.getAll(),
      paymentQueries.getAll(),
    ])
    const month = getCurrentMonth()
    const result = []
    for (const c of customers) {
      const cDeliv = allDeliveries.filter(d => d.customerId === c.id)
      const cPay = allPayments.filter(p => p.customerId === c.id)
      const allPresent = cDeliv.filter(d => d.isPresent)
      const totalDeliveryAmount = Math.round(allPresent.reduce((s, d) => s + d.amount, 0) * 100) / 100
      const totalPaid = Math.round(cPay.reduce((s, p) => s + p.amount, 0) * 100) / 100
      const pendingBalance = Math.max(0, calculatePendingBalance(totalDeliveryAmount, totalPaid))
      if (pendingBalance > 0) {
        const monthPresent = allPresent.filter(d => d.date.startsWith(month))
        result.push({
          customer: c,
          totalDeliveryDays: allPresent.length,
          totalAbsentDays: cDeliv.filter(d => !d.isPresent).length,
          totalLitres: Math.round(allPresent.reduce((s, d) => s + d.quantity, 0) * 100) / 100,
          monthLitres: Math.round(monthPresent.reduce((s, d) => s + d.quantity, 0) * 100) / 100,
          totalDeliveryAmount,
          totalPaid,
          pendingBalance,
        })
      }
    }
    return result.sort((a, b) => b.pendingBalance - a.pendingBalance)
  },
}
