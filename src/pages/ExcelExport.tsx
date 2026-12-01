import { useState } from 'react'
import { FileSpreadsheet, Download, Calendar, CheckCircle, AlertCircle, Upload, FileText } from 'lucide-react'
import { exportService } from '../services/exportService'
import { backupService } from '../services/backupService'
import { formatMonth } from '../utils/formatters'
import { getCurrentMonth } from '../utils/calculations'

export default function ExcelExport() {
  const [month, setMonth] = useState(getCurrentMonth())
  const [useDateRange, setUseDateRange] = useState(false)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)

  const currentFilter = useDateRange
    ? { month, fromDate: fromDate || undefined, toDate: toDate || undefined }
    : { month }

  async function handleExportExcel() {
    setExporting(true)
    setStatus(null)
    try {
      const { fileName, counts } = await exportService.exportExcel(currentFilter)
      setStatus({
        type: 'success',
        msg: `Saved ${fileName} (${counts.customers} customers, ${counts.deliveries} deliveries, ${counts.payments} payments, ${counts.pending} pending)!`,
      })
    } catch (err) {
      setStatus({ type: 'error', msg: `Export failed: ${(err as Error).message}` })
    } finally { setExporting(false) }
  }

  async function handleExportCSV(sheet: 'customers' | 'attendance' | 'payments' | 'pending') {
    setStatus(null)
    try {
      const fileName = await exportService.exportCSV(sheet, currentFilter)
      setStatus({ type: 'success', msg: `CSV exported: ${fileName}` })
    } catch (err) {
      setStatus({ type: 'error', msg: `CSV export failed: ${(err as Error).message}` })
    }
  }

  async function handleImportCustomers(file: File) {
    setImporting(true)
    setStatus(null)
    try {
      const { imported, skipped } = await backupService.importCustomersFromSpreadsheet(file)
      setStatus({
        type: 'success',
        msg: `Imported ${imported} customers (${skipped} skipped/duplicates).`,
      })
    } catch (err) {
      setStatus({ type: 'error', msg: `Import failed: ${(err as Error).message}` })
    } finally { setImporting(false) }
  }

  const SHEETS = [
    { name: 'Sheet 1: Customer Details', desc: 'All customer master data with daily rates' },
    { name: 'Sheet 2: Daily Attendance', desc: useDateRange && (fromDate || toDate) ? `Deliveries (${fromDate || 'start'} to ${toDate || 'end'})` : `Deliveries for ${formatMonth(month)}` },
    { name: 'Sheet 3: Payment History', desc: useDateRange && (fromDate || toDate) ? `Payments (${fromDate || 'start'} to ${toDate || 'end'})` : `Payments for ${formatMonth(month)}` },
    { name: 'Sheet 4: Monthly Reports', desc: `Monthly totals & balances for ${formatMonth(month)}` },
    { name: 'Sheet 5: Pending Payments', desc: 'All customers with outstanding balances' },
  ]

  return (
    <div className="p-4 space-y-5 max-w-3xl mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-green-500 rounded-2xl p-5 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <FileSpreadsheet className="w-8 h-8 opacity-90" />
          <div>
            <h2 className="font-bold text-lg">Excel & CSV Export / Import</h2>
            <p className="text-green-100 text-sm">ఎక్సెల్ మరియు CSV ఎక్స్‌పోర్ట్ · Works 100% offline</p>
          </div>
        </div>
      </div>

      {/* Month & Date range filter */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">
            <Calendar className="w-4 h-4 inline mr-1.5 text-green-600" />Select Month
          </label>
          <input type="month" value={month} onChange={e => setMonth(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500" />
          <p className="text-xs text-gray-400 mt-1">Selected: {formatMonth(month)}</p>
        </div>

        <label className="flex items-center gap-2 pt-2 border-t border-gray-100 cursor-pointer">
          <input type="checkbox" checked={useDateRange} onChange={e => setUseDateRange(e.target.checked)} className="w-4 h-4 accent-green-600" />
          <span className="text-xs font-semibold text-gray-700">Filter Attendance & Payments by custom Date Range</span>
        </label>

        {useDateRange && (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">From Date</label>
              <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">To Date</label>
              <input type="date" value={toDate} onChange={e => setToDate(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
          </div>
        )}
      </div>

      {/* Sheets preview */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <h3 className="font-bold text-gray-800 mb-3">5-Sheet Excel Workbook</h3>
        <div className="space-y-2">
          {SHEETS.map((s, i) => (
            <div key={i} className="flex items-start gap-3 p-3 bg-emerald-50 rounded-xl">
              <div className="w-6 h-6 bg-green-600 rounded flex items-center justify-center text-white text-xs font-bold flex-shrink-0">{i + 1}</div>
              <div>
                <p className="text-sm font-semibold text-gray-800">{s.name}</p>
                <p className="text-xs text-gray-500">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Status */}
      {status && (
        <div className={`flex items-center gap-3 p-4 rounded-2xl border ${status.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {status.type === 'success' ? <CheckCircle className="w-5 h-5 flex-shrink-0" /> : <AlertCircle className="w-5 h-5 flex-shrink-0" />}
          <p className="text-sm font-medium">{status.msg}</p>
        </div>
      )}

      {/* Primary Excel Export button */}
      <button onClick={handleExportExcel} disabled={exporting} className="w-full flex items-center justify-center gap-3 py-4 bg-green-600 text-white rounded-2xl text-base font-bold hover:bg-green-700 disabled:opacity-60 transition-all shadow-lg active:scale-95">
        {exporting ? (
          <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Generating Excel...</>
        ) : (
          <><Download className="w-6 h-6" /> Export 5-Sheet Excel (.xlsx)</>
        )}
      </button>

      {/* CSV Exports */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        <h3 className="font-bold text-gray-800 flex items-center gap-2 text-sm">
          <FileText className="w-4 h-4 text-green-600" /> Quick CSV Exports
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {([
            { id: 'customers', label: 'Customers CSV' },
            { id: 'attendance', label: 'Attendance CSV' },
            { id: 'payments', label: 'Payments CSV' },
            { id: 'pending', label: 'Pending CSV' },
          ] as const).map(item => (
            <button key={item.id} onClick={() => handleExportCSV(item.id)}
              className="py-2.5 px-3 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-green-50 hover:border-green-300 transition-colors">
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* CSV/Excel Customer Import */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-2">
        <h3 className="font-bold text-gray-800 text-sm">Import Customers from Excel or CSV</h3>
        <p className="text-xs text-gray-500">Columns supported: Name, Mobile, Address, Daily Quantity (L), Price/Litre (₹), Joining Date, Status</p>
        <label className="mt-2 w-full flex items-center justify-center gap-2 py-3 px-4 bg-blue-50 border border-blue-200 text-blue-700 rounded-xl text-sm font-semibold hover:bg-blue-100 transition-colors cursor-pointer">
          <Upload className="w-4 h-4" />
          {importing ? 'Importing...' : 'Select .xlsx or .csv File'}
          <input type="file" accept=".xlsx,.xls,.csv" className="hidden" disabled={importing}
            onChange={e => { if (e.target.files?.[0]) handleImportCustomers(e.target.files[0]); e.target.value = '' }} />
        </label>
      </div>
    </div>
  )
}
