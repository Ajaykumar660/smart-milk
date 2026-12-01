import { useEffect, useState, useCallback } from 'react'
import { CalendarCheck, ChevronLeft, ChevronRight, Users, Droplets, IndianRupee, CheckSquare, Square, RefreshCw, Edit3 } from 'lucide-react'
import { attendanceService } from '../services/attendanceService'
import { customerService } from '../services/customerService'
import { reportService } from '../services/reportService'
import { formatCurrency, formatLitres } from '../utils/formatters'
import { getCurrentDate } from '../utils/calculations'
import LoadingSpinner from '../components/common/LoadingSpinner'
import Modal from '../components/common/Modal'
import type { Customer, DailyDelivery } from '../types'

interface AttendanceRow {
  customer: Customer
  delivery: DailyDelivery | null
  totalDue: number
}

export default function DailyAttendance() {
  const [date, setDate] = useState(getCurrentDate())
  const [rows, setRows] = useState<AttendanceRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [summary, setSummary] = useState({ present: 0, absent: 0, litres: 0, income: 0 })
  const [editingRow, setEditingRow] = useState<AttendanceRow | null>(null)
  const [editQty, setEditQty] = useState('')
  const [editPrice, setEditPrice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [customers, deliveries, balancesMap] = await Promise.all([
        customerService.getActive(),
        attendanceService.getByDate(date),
        reportService.getAllCustomerBalancesMap(),
      ])
      const deliveryMap = new Map(deliveries.map(d => [d.customerId, d]))
      const r: AttendanceRow[] = customers.map(c => ({
        customer: c,
        delivery: deliveryMap.get(c.id) || null,
        totalDue: balancesMap.get(c.id)?.pendingBalance ?? 0,
      }))
      setRows(r)
      const present = r.filter(x => x.delivery?.isPresent)
      setSummary({
        present: present.length,
        absent: r.filter(x => x.delivery && !x.delivery.isPresent).length,
        litres: present.reduce((s, x) => s + (x.delivery?.quantity || 0), 0),
        income: present.reduce((s, x) => s + (x.delivery?.amount || 0), 0),
      })
    } finally { setLoading(false) }
  }, [date])

  useEffect(() => { load() }, [load])

  async function handleToggle(customerId: string, isPresent: boolean) {
    setSaving(customerId)
    try {
      await attendanceService.markAttendance(customerId, date, isPresent)
      await load()
    } finally { setSaving(null) }
  }

  async function handleSaveCustomDelivery(e: React.FormEvent) {
    e.preventDefault()
    if (!editingRow) return
    const qty = parseFloat(editQty)
    const price = parseFloat(editPrice)
    if (!qty || qty <= 0 || !price || price <= 0) return
    setSaving(editingRow.customer.id)
    try {
      await attendanceService.markAttendance(editingRow.customer.id, date, true, qty, price)
      setEditingRow(null)
      await load()
    } finally { setSaving(null) }
  }

  async function markAll(isPresent: boolean) {
    setSaving('all')
    try {
      if (isPresent) await attendanceService.bulkMarkPresent(date)
      else await attendanceService.bulkMarkAbsent(date)
      await load()
    } finally { setSaving(null) }
  }

  function changeDate(offset: number) {
    const d = new Date(date + 'T00:00:00')
    d.setDate(d.getDate() + offset)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    setDate(`${y}-${m}-${day}`)
  }

  return (
    <div className="p-4 space-y-4 max-w-4xl mx-auto">
      {/* Date navigator */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <div className="flex items-center justify-between">
          <button onClick={() => changeDate(-1)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors" aria-label="Previous day">
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div className="text-center">
            <input type="date" value={date} max={getCurrentDate()} onChange={e => setDate(e.target.value)}
              className="text-base font-bold text-gray-900 text-center border-0 focus:outline-none focus:ring-2 focus:ring-green-500 rounded-lg px-2 py-1" />
            <p className="text-xs text-gray-400 mt-0.5">
              {new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <button onClick={() => changeDate(1)} disabled={date >= getCurrentDate()} className="p-2 hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-30" aria-label="Next day">
            <ChevronRight className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { label: 'Present', value: summary.present, icon: CheckSquare, color: 'text-green-700', bg: 'bg-green-50' },
          { label: 'Absent', value: summary.absent, icon: Square, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Litres', value: formatLitres(summary.litres), icon: Droplets, color: 'text-cyan-700', bg: 'bg-cyan-50' },
          { label: 'Income', value: formatCurrency(summary.income), icon: IndianRupee, color: 'text-purple-700', bg: 'bg-purple-50' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-xl p-2.5 text-center`}>
            <s.icon className={`w-4 h-4 ${s.color} mx-auto mb-1`} />
            <p className={`text-xs font-bold ${s.color} leading-tight`}>{s.value}</p>
            <p className="text-xs text-gray-400">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Bulk actions */}
      <div className="flex gap-2">
        <button onClick={() => markAll(true)} disabled={!!saving} className="flex-1 py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
          <Users className="w-4 h-4" /> All Present
        </button>
        <button onClick={() => markAll(false)} disabled={!!saving} className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
          <Users className="w-4 h-4" /> All Absent
        </button>
        <button onClick={load} className="p-2.5 border border-gray-200 bg-white rounded-xl hover:bg-gray-50 transition-colors" aria-label="Refresh">
          <RefreshCw className="w-5 h-5 text-gray-600" />
        </button>
      </div>

      {/* Attendance list */}
      {loading ? <LoadingSpinner text="Loading attendance..." /> : (
        <div className="space-y-2.5">
          {rows.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <CalendarCheck className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-lg font-medium">No Active Customers</p>
              <p className="text-sm mt-1">Add customers to start tracking attendance</p>
            </div>
          ) : rows.map(row => {
            const { customer, delivery, totalDue } = row
            const isPresent = delivery?.isPresent ?? null
            const isSaving = saving === customer.id || saving === 'all'
            const todayAmount = delivery ? (delivery.isPresent ? delivery.amount : 0) : customer.dailyCost
            const shownQty = delivery && delivery.isPresent ? delivery.quantity : customer.dailyQuantity
            const shownPrice = delivery ? delivery.pricePerLitre : customer.pricePerLitre

            return (
              <div key={customer.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all ${
                isPresent === true ? 'border-green-300 bg-green-50/20' : isPresent === false ? 'border-red-200 bg-red-50/10' : 'border-gray-100'
              }`}>
                <div className="p-4 flex items-center gap-3">
                  {/* Present Checkbox */}
                  <label className="flex items-center cursor-pointer flex-shrink-0" title="Mark Present">
                    <input
                      type="checkbox"
                      checked={isPresent === true}
                      disabled={isSaving}
                      onChange={e => handleToggle(customer.id, e.target.checked)}
                      className="w-6 h-6 rounded-lg accent-green-600 cursor-pointer"
                    />
                  </label>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-gray-900 truncate">{customer.name}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRow(row)
                          setEditQty(String(shownQty))
                          setEditPrice(String(shownPrice))
                        }}
                        className="p-1 text-gray-400 hover:text-blue-600 rounded-md"
                        title="Edit quantity/rate for this day"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500 mt-0.5">
                      <span className="text-green-700 font-semibold">{shownQty}L × {formatCurrency(shownPrice)}/L</span>
                      <span className="font-semibold text-gray-800">
                        Today's Amount: {formatCurrency(isPresent === false ? 0 : todayAmount)}
                      </span>
                      <span className={`font-bold ${totalDue > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                        Total Due: {formatCurrency(totalDue)}
                      </span>
                    </div>
                    {delivery && (
                      <p className={`text-xs font-medium mt-1 ${isPresent ? 'text-green-700' : 'text-red-600'}`}>
                        {isPresent ? `✓ Present · Charged ${formatCurrency(delivery.amount)}` : '✗ Absent · ₹0.00 charged'}
                      </p>
                    )}
                  </div>

                  {/* Quick Present / Absent buttons */}
                  <div className="flex flex-col gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleToggle(customer.id, true)}
                      disabled={isSaving}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        isPresent === true ? 'bg-green-600 text-white shadow-sm' : 'border border-green-300 text-green-600 hover:bg-green-50'
                      } disabled:opacity-60`}
                    >Present</button>
                    <button
                      onClick={() => handleToggle(customer.id, false)}
                      disabled={isSaving}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        isPresent === false ? 'bg-red-500 text-white shadow-sm' : 'border border-red-300 text-red-500 hover:bg-red-50'
                      } disabled:opacity-60`}
                    >Absent</button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Edit delivery record modal */}
      <Modal isOpen={!!editingRow} onClose={() => setEditingRow(null)} title={`Edit Delivery (${date})`}>
        {editingRow && (
          <form onSubmit={handleSaveCustomDelivery} className="space-y-4">
            <p className="text-sm font-semibold text-gray-800">{editingRow.customer.name}</p>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Milk Quantity (Litres)</label>
              <input type="number" step="0.5" min="0.5" value={editQty} onChange={e => setEditQty(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Price Per Litre (₹)</label>
              <input type="number" step="1" min="1" value={editPrice} onChange={e => setEditPrice(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm font-semibold text-green-800">
              Calculated Cost: {formatCurrency((parseFloat(editQty) || 0) * (parseFloat(editPrice) || 0))}
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setEditingRow(null)} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700">Cancel</button>
              <button type="submit" className="flex-1 py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold">Save Delivery</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
