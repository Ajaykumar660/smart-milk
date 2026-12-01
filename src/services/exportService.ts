import * as XLSX from 'xlsx'
import { customerService } from './customerService'
import { paymentService } from './paymentService'
import { reportService } from './reportService'
import { dbGetAll } from '../db/database'
import { STORES } from '../db/schema'
import { formatDate } from '../utils/formatters'
import type { Customer, DailyDelivery, Payment } from '../types'

export interface ExportFilter {
  month: string // YYYY-MM
  fromDate?: string // YYYY-MM-DD
  toDate?: string // YYYY-MM-DD
}

function inFilter(date: string, filter: ExportFilter): boolean {
  if (filter.fromDate && filter.toDate) {
    return date >= filter.fromDate && date <= filter.toDate
  }
  if (filter.fromDate) return date >= filter.fromDate
  if (filter.toDate) return date <= filter.toDate
  return date.startsWith(filter.month)
}

export const exportService = {
  async buildWorkbook(filter: ExportFilter): Promise<{ wb: XLSX.WorkBook; fileName: string; counts: Record<string, number> }> {
    const wb = XLSX.utils.book_new()

    const [customers, allDeliveries, allPayments, pending] = await Promise.all([
      customerService.getAll(),
      dbGetAll<DailyDelivery>(STORES.DAILY_DELIVERIES),
      paymentService.getAll(),
      reportService.getPendingCustomers(),
    ])

    const customerMap = new Map<string, Customer>(customers.map(c => [c.id, c]))

    // Sheet 1: Customer Details
    const custData = [
      ['Customer ID', 'Name', 'Mobile', 'Address', 'Daily Quantity (L)', 'Price/Litre (₹)', 'Daily Cost (₹)', 'Joining Date', 'Status'],
      ...customers.map(c => [
        c.id,
        c.name,
        c.mobile,
        c.address,
        c.dailyQuantity,
        c.pricePerLitre,
        c.dailyCost,
        formatDate(c.joiningDate),
        c.isActive ? 'Active' : 'Inactive',
      ]),
    ]
    const ws1 = XLSX.utils.aoa_to_sheet(custData)
    ws1['!cols'] = [{ wch: 24 }, { wch: 22 }, { wch: 14 }, { wch: 26 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 10 }]
    XLSX.utils.book_append_sheet(wb, ws1, 'Customer Details')

    // Sheet 2: Daily Attendance (filtered by date range or month)
    const filteredDeliveries = allDeliveries
      .filter(d => inFilter(d.date, filter))
      .sort((a, b) =>
        a.date.localeCompare(b.date) ||
        (customerMap.get(a.customerId)?.name || '').localeCompare(customerMap.get(b.customerId)?.name || '')
      )
    const attendData = [
      ['Date', 'Customer ID', 'Customer Name', 'Mobile', 'Status', 'Quantity (L)', 'Price/L (₹)', 'Amount (₹)'],
      ...filteredDeliveries.map(d => {
        const c = customerMap.get(d.customerId)
        return [
          formatDate(d.date),
          d.customerId,
          c?.name || d.customerId,
          c?.mobile || '',
          d.isPresent ? 'Present' : 'Absent',
          d.isPresent ? d.quantity : 0,
          d.pricePerLitre,
          d.isPresent ? d.amount : 0,
        ]
      }),
    ]
    const ws2 = XLSX.utils.aoa_to_sheet(attendData)
    ws2['!cols'] = [{ wch: 12 }, { wch: 20 }, { wch: 20 }, { wch: 14 }, { wch: 10 }, { wch: 14 }, { wch: 12 }, { wch: 12 }]
    XLSX.utils.book_append_sheet(wb, ws2, 'Daily Attendance')

    // Sheet 3: Payment History (filtered)
    const filteredPayments = allPayments
      .filter(p => inFilter(p.date, filter))
      .sort((a, b) => a.date.localeCompare(b.date))
    const payData = [
      ['Date', 'Customer ID', 'Customer Name', 'Mobile', 'Amount (₹)', 'Method', 'Note'],
      ...filteredPayments.map((p: Payment) => {
        const c = customerMap.get(p.customerId)
        return [
          formatDate(p.date),
          p.customerId,
          c?.name || p.customerId,
          c?.mobile || '',
          p.amount,
          p.method.toUpperCase(),
          p.note,
        ]
      }),
    ]
    const ws3 = XLSX.utils.aoa_to_sheet(payData)
    ws3['!cols'] = [{ wch: 12 }, { wch: 20 }, { wch: 20 }, { wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 22 }]
    XLSX.utils.book_append_sheet(wb, ws3, 'Payment History')

    // Sheet 4: Monthly Reports
    const summaryRows = await Promise.all(
      customers.map(async c => {
        const s = await reportService.getCustomerSummary(c.id, filter.month)
        return [
          c.name,
          c.mobile,
          c.isActive ? 'Active' : 'Inactive',
          s.totalDeliveryDays,
          s.totalAbsentDays,
          s.totalLitres,
          s.totalDeliveryAmount,
          s.totalPaid,
          s.pendingBalance,
          s.overallPending,
        ]
      })
    )
    const monthData = [
      ['Customer Name', 'Mobile', 'Status', 'Delivery Days', 'Absent Days', 'Total Litres', 'Monthly Amount (₹)', 'Monthly Paid (₹)', 'Monthly Balance (₹)', 'Total Due All-Time (₹)'],
      ...summaryRows,
    ]
    const ws4 = XLSX.utils.aoa_to_sheet(monthData)
    ws4['!cols'] = [{ wch: 20 }, { wch: 14 }, { wch: 10 }, { wch: 13 }, { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 20 }]
    XLSX.utils.book_append_sheet(wb, ws4, 'Monthly Reports')

    // Sheet 5: Pending Payments
    const pendingData = [
      ['Customer Name', 'Mobile', 'Address', 'Total Delivery Days', 'Total Litres', 'Total Delivery Amount (₹)', 'Total Paid (₹)', 'Pending Balance (₹)'],
      ...pending.map((p: any) => [
        p.customer.name,
        p.customer.mobile,
        p.customer.address,
        p.totalDeliveryDays,
        p.totalLitres,
        p.totalDeliveryAmount,
        p.totalPaid,
        p.pendingBalance,
      ]),
    ]
    const ws5 = XLSX.utils.aoa_to_sheet(pendingData)
    ws5['!cols'] = [{ wch: 20 }, { wch: 14 }, { wch: 24 }, { wch: 18 }, { wch: 12 }, { wch: 22 }, { wch: 16 }, { wch: 18 }]
    XLSX.utils.book_append_sheet(wb, ws5, 'Pending Payments')

    const label = filter.fromDate && filter.toDate ? `${filter.fromDate}_to_${filter.toDate}` : filter.month
    const fileName = `MilkBusiness_${label}.xlsx`
    return {
      wb,
      fileName,
      counts: {
        customers: customers.length,
        deliveries: filteredDeliveries.length,
        payments: filteredPayments.length,
        pending: pending.length,
      },
    }
  },

  async exportExcel(filter: ExportFilter): Promise<{ fileName: string; counts: Record<string, number> }> {
    const { wb, fileName, counts } = await this.buildWorkbook(filter)
    XLSX.writeFile(wb, fileName)
    return { fileName, counts }
  },

  async exportCSV(sheetType: 'customers' | 'attendance' | 'payments' | 'pending', filter: ExportFilter): Promise<string> {
    const { wb } = await this.buildWorkbook(filter)
    const sheetMap = {
      customers: 'Customer Details',
      attendance: 'Daily Attendance',
      payments: 'Payment History',
      pending: 'Pending Payments',
    }
    const ws = wb.Sheets[sheetMap[sheetType]]
    const csv = XLSX.utils.sheet_to_csv(ws)
    const fileName = `MilkBusiness_${sheetType}_${filter.month}.csv`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    return fileName
  },
}
