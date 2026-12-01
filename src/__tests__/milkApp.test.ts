import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { IndexedDbAdapter } from '../db/indexedDbAdapter'
import { setDatabaseAdapter, exportDatabase, importDatabase, dbGetAll } from '../db/database'
import { STORES } from '../db/schema'
import { customerService } from '../services/customerService'
import { attendanceService } from '../services/attendanceService'
import { paymentService } from '../services/paymentService'
import { reportService } from '../services/reportService'
import { exportService } from '../services/exportService'
import { aiService } from '../services/aiService'
import { calculateDailyCost, calculatePendingBalance, getCurrentDate, getCurrentMonth } from '../utils/calculations'

let adapter: IndexedDbAdapter

beforeEach(async () => {
  adapter = new IndexedDbAdapter()
  setDatabaseAdapter(adapter)
  for (const store of Object.values(STORES)) {
    await adapter.clear(store)
  }
})

describe('Smart Milk Business - Core Logic & Offline Database', () => {
  it('calculates daily cost and pending balance accurately', () => {
    expect(calculateDailyCost(1.5, 60)).toBe(90)
    expect(calculateDailyCost(0.5, 60)).toBe(30)
    expect(calculatePendingBalance(900, 350)).toBe(550)
  })

  it('adds and edits a customer with automatic daily cost calculation', async () => {
    const c = await customerService.add({
      name: 'Ravi Kumar',
      mobile: '9876543210',
      address: 'Main Road',
      dailyQuantity: 1,
      pricePerLitre: 60,
      joiningDate: getCurrentDate(),
      isActive: true,
    })
    expect(c.dailyCost).toBe(60)

    const updated = await customerService.update(c.id, { dailyQuantity: 1.5, pricePerLitre: 64 })
    expect(updated.dailyCost).toBe(96)
  })

  it('marks Present and Absent, prevents duplicates, and updates monthly summaries', async () => {
    const today = getCurrentDate()
    const month = getCurrentMonth()
    const c = await customerService.add({
      name: 'Sita Devi',
      mobile: '9876543211',
      address: 'Temple Street',
      dailyQuantity: 0.5,
      pricePerLitre: 60,
      joiningDate: today,
      isActive: true,
    })

    // Mark Present
    const d1 = await attendanceService.markAttendance(c.id, today, true)
    expect(d1.isPresent).toBe(true)
    expect(d1.amount).toBe(30)

    // Mark Present again on same date -> no duplicate record!
    const d2 = await attendanceService.markAttendance(c.id, today, true)
    expect(d2.id).toBe(d1.id)
    const allDeliveries = await attendanceService.getByDate(today)
    expect(allDeliveries.filter(d => d.customerId === c.id)).toHaveLength(1)

    // Mark Absent -> charges ₹0
    const d3 = await attendanceService.markAttendance(c.id, today, false)
    expect(d3.isPresent).toBe(false)
    expect(d3.amount).toBe(0)

    // Mark Present on another date in same month & check summary
    const day2 = `${month}-02`
    await attendanceService.markAttendance(c.id, day2, true)
    const summary = await reportService.getCustomerSummary(c.id, month)
    expect(summary.totalDeliveryDays).toBe(1)
    expect(summary.totalAbsentDays).toBe(1)
    expect(summary.totalLitres).toBe(0.5)
    expect(summary.totalDeliveryAmount).toBe(30)

    // Monthly_Summaries table in DB should also be updated automatically
    const dbSummaries = await dbGetAll(STORES.MONTHLY_SUMMARIES)
    expect(dbSummaries.length).toBe(1)
  })

  it('supports partial payments and never counts unpaid deliveries as received income', async () => {
    const month = getCurrentMonth()
    const c = await customerService.add({
      name: 'Lakshmi',
      mobile: '9876543212',
      address: 'Ward 4',
      dailyQuantity: 2,
      pricePerLitre: 50,
      joiningDate: `${month}-01`,
      isActive: true,
    })

    // 3 days present = ₹300 billed
    await attendanceService.markAttendance(c.id, `${month}-01`, true)
    await attendanceService.markAttendance(c.id, `${month}-02`, true)
    await attendanceService.markAttendance(c.id, `${month}-03`, true)

    // Partial payment of ₹120
    await paymentService.add({
      customerId: c.id,
      date: `${month}-03`,
      amount: 120,
      method: 'upi',
      note: 'Partial',
    })

    const stats = await reportService.getDashboardStats()
    expect(stats.monthlyIncome).toBe(300)
    expect(stats.totalPaymentsReceived).toBe(120)
    expect(stats.pendingPayments).toBe(180)

    const summary = await reportService.getCustomerSummary(c.id, month)
    expect(summary.pendingBalance).toBe(180)
  })

  it('persists data across simulated app restart and JSON backup/restore', async () => {
    const c = await customerService.add({
      name: 'Ramesh',
      mobile: '9876543213',
      address: 'Bazaar',
      dailyQuantity: 1,
      pricePerLitre: 55,
      joiningDate: getCurrentDate(),
      isActive: true,
    })
    await attendanceService.markAttendance(c.id, getCurrentDate(), true)

    // Simulate restart by closing and re-opening IndexedDB adapter
    adapter.resetConnection()
    const newAdapter = new IndexedDbAdapter()
    setDatabaseAdapter(newAdapter)
    const persisted = await customerService.getAll()
    expect(persisted).toHaveLength(1)
    expect(persisted[0].name).toBe('Ramesh')

    // Backup & Restore
    const backup = await exportDatabase()
    await newAdapter.clear(STORES.CUSTOMERS)
    await newAdapter.clear(STORES.DAILY_DELIVERIES)
    expect(await customerService.getAll()).toHaveLength(0)

    await importDatabase(backup)
    expect(await customerService.getAll()).toHaveLength(1)
    expect(await attendanceService.getByDate(getCurrentDate())).toHaveLength(1)
  })

  it('builds a 5-sheet Excel workbook offline', async () => {
    const today = getCurrentDate()
    const month = getCurrentMonth()
    const c = await customerService.add({
      name: 'Kiran',
      mobile: '9876543214',
      address: 'Colony',
      dailyQuantity: 1,
      pricePerLitre: 60,
      joiningDate: today,
      isActive: true,
    })
    await attendanceService.markAttendance(c.id, today, true)

    const { wb, counts } = await exportService.buildWorkbook({ month })
    expect(wb.SheetNames).toEqual([
      'Customer Details',
      'Daily Attendance',
      'Payment History',
      'Monthly Reports',
      'Pending Payments',
    ])
    expect(counts.customers).toBe(1)
    expect(counts.deliveries).toBe(1)
    expect(counts.pending).toBe(1)
  })

  it('answers database & general questions in English and Telugu', async () => {
    const today = getCurrentDate()
    const c = await customerService.add({
      name: 'Venkat',
      mobile: '9876543215',
      address: 'Hill View',
      dailyQuantity: 2.5,
      pricePerLitre: 60,
      joiningDate: today,
      isActive: true,
    })
    await attendanceService.markAttendance(c.id, today, true)

    const enMilk = await aiService.chat('How much milk was delivered today?', [])
    expect(enMilk).toContain('2.5 litres')

    const enPending = await aiService.chat('Who has pending payments?', [])
    expect(enPending).toContain('Venkat')
    expect(enPending).toContain('150.00')

    const teMilk = await aiService.chat('ఈ రోజు ఎంత పాలు పోసాము?', [])
    expect(teMilk).toContain('2.5 లీటర్లు')

    const teProfit = await aiService.chat('లాభం అంటే ఏమిటి?', [])
    expect(teProfit).toContain('లాభం')
  })
})
