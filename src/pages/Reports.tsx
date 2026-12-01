import { useEffect, useState } from 'react'
import { BarChart3, TrendingUp, IndianRupee, Calendar } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { reportService } from '../services/reportService'
import { customerService } from '../services/customerService'
import { formatCurrency, formatMonth } from '../utils/formatters'
import { getCurrentMonth } from '../utils/calculations'
import LoadingSpinner from '../components/common/LoadingSpinner'

const COLORS = ['#16a34a', '#0ea5e9', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

export default function Reports() {
  const [month, setMonth] = useState(getCurrentMonth())
  const [monthlyData, setMonthlyData] = useState<any[]>([])
  const [dailyData, setDailyData] = useState<any[]>([])
  const [pendingCustomers, setPendingCustomers] = useState<any[]>([])
  const [customerStats, setCustomerStats] = useState<any[]>([])
  const [selectedMonthTotals, setSelectedMonthTotals] = useState({ delivery: 0, received: 0, litres: 0, days: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [month])

  async function load() {
    setLoading(true)
    try {
      const [monthly, daily, pending, customers] = await Promise.all([
        reportService.getMonthlyChartData(6),
        reportService.getDailyChartData(14),
        reportService.getPendingCustomers(),
        customerService.getAll(),
      ])
      setMonthlyData(monthly)
      setDailyData(daily)
      setPendingCustomers(pending)

      const allCustomerSummaries = await Promise.all(
        customers.map(async c => {
          const s = await reportService.getCustomerSummary(c.id, month)
          return { name: c.name.split(' ')[0], value: s.totalDeliveryAmount, paid: s.totalPaid, litres: s.totalLitres, days: s.totalDeliveryDays }
        })
      )
      setSelectedMonthTotals({
        delivery: allCustomerSummaries.reduce((sum, s) => sum + s.value, 0),
        received: allCustomerSummaries.reduce((sum, s) => sum + s.paid, 0),
        litres: allCustomerSummaries.reduce((sum, s) => sum + s.litres, 0),
        days: allCustomerSummaries.reduce((sum, s) => sum + s.days, 0),
      })
      setCustomerStats(allCustomerSummaries.filter(s => s.value > 0).slice(0, 6))
    } finally { setLoading(false) }
  }

  const totalPending = pendingCustomers.reduce((s: number, p: any) => s + p.pendingBalance, 0)

  if (loading) return <LoadingSpinner text="Loading reports..." />

  return (
    <div className="p-4 space-y-5 max-w-5xl mx-auto">
      {/* Month selector */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
        <Calendar className="w-5 h-5 text-green-600" />
        <div className="flex-1">
          <label className="text-xs font-semibold text-gray-600">Report Month</label>
          <input type="month" value={month} onChange={e => setMonth(e.target.value)}
            className="block w-full text-sm font-bold text-gray-900 border-0 p-0 mt-0.5 focus:outline-none focus:ring-0" />
        </div>
        <span className="text-sm font-medium text-green-700">{formatMonth(month)}</span>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-green-50 rounded-2xl p-3 text-center border border-green-100">
          <TrendingUp className="w-5 h-5 text-green-600 mx-auto mb-1" />
          <p className="text-sm font-bold text-green-700">{formatCurrency(selectedMonthTotals.delivery)}</p>
          <p className="text-xs text-gray-500">Delivery ({selectedMonthTotals.litres}L)</p>
        </div>
        <div className="bg-blue-50 rounded-2xl p-3 text-center border border-blue-100">
          <IndianRupee className="w-5 h-5 text-blue-600 mx-auto mb-1" />
          <p className="text-sm font-bold text-blue-700">{formatCurrency(selectedMonthTotals.received)}</p>
          <p className="text-xs text-gray-500">Received</p>
        </div>
        <div className="bg-orange-50 rounded-2xl p-3 text-center border border-orange-100">
          <BarChart3 className="w-5 h-5 text-orange-600 mx-auto mb-1" />
          <p className="text-sm font-bold text-orange-700">{formatCurrency(totalPending)}</p>
          <p className="text-xs text-gray-500">Total Pending</p>
        </div>
      </div>

      {/* Daily delivery bar chart */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <h3 className="font-bold text-gray-800 mb-4">Daily Deliveries (14 Days)</h3>
        <ResponsiveContainer width="100%" height={190}>
          <BarChart data={dailyData} margin={{ top: 0, right: 0, left: -15, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="label" tick={{ fontSize: 9 }} />
            <YAxis tick={{ fontSize: 9 }} />
            <Tooltip formatter={(v: any, name: any) => [name === 'Income' ? formatCurrency(Number(v)) : v, name]} />
            <Bar dataKey="customers" fill="#dcfce7" radius={[3, 3, 0, 0]} name="Customers" />
            <Bar dataKey="income" fill="#16a34a" radius={[3, 3, 0, 0]} name="Income" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Monthly comparison */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <h3 className="font-bold text-gray-800 mb-4">Monthly Comparison (6 Months)</h3>
        <ResponsiveContainer width="100%" height={190}>
          <BarChart data={monthlyData} margin={{ top: 0, right: 0, left: -15, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
            <Bar dataKey="income" fill="#16a34a" radius={[4, 4, 0, 0]} name="Delivery Amount" />
            <Bar dataKey="received" fill="#0ea5e9" radius={[4, 4, 0, 0]} name="Received" />
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-4 mt-2 justify-center">
          <span className="flex items-center gap-1.5 text-xs text-gray-500"><span className="w-3 h-3 rounded-full bg-green-600 inline-block" />Delivery</span>
          <span className="flex items-center gap-1.5 text-xs text-gray-500"><span className="w-3 h-3 rounded-full bg-sky-500 inline-block" />Received</span>
        </div>
      </div>

      {/* Customer share pie */}
      {customerStats.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <h3 className="font-bold text-gray-800 mb-4">Customer Delivery Share ({formatMonth(month)})</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={customerStats}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={75}
                label={({ name, percent }: any) => `${name ?? ''} ${((percent ?? 0) * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {customerStats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Pending list */}
      {pendingCustomers.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <h3 className="font-bold text-gray-800 mb-3">Pending Payments</h3>
          <div className="space-y-2">
            {pendingCustomers.map((p: any) => (
              <div key={p.customer.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-semibold text-gray-800">{p.customer.name}</p>
                  <p className="text-xs text-gray-400">{p.totalDeliveryDays} days · {formatCurrency(p.totalDeliveryAmount)} total</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-orange-600">{formatCurrency(p.pendingBalance)}</p>
                  <p className="text-xs text-gray-400">Paid: {formatCurrency(p.totalPaid)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
