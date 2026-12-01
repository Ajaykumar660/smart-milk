import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users, CalendarCheck, CalendarX, Droplets, IndianRupee,
  TrendingUp, Wallet, AlertCircle, Plus, Database,
  FileSpreadsheet, BarChart3, Bot, Milk
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Area, AreaChart
} from 'recharts'
import dairyBg from '../assets/dairy-bg.jpg'
import { reportService } from '../services/reportService'
import { formatCurrency, formatLitres, formatMonth } from '../utils/formatters'
import { getCurrentMonth } from '../utils/calculations'
import LoadingSpinner from '../components/common/LoadingSpinner'
import type { DashboardStats } from '../types'

interface StatCardProps {
  title: string; titleTe?: string; value: string | number; subtitle?: string;
  icon: React.ElementType; color: string; bg: string
}

function StatCard({ title, titleTe, value, subtitle, icon: Icon, color, bg }: StatCardProps) {
  return (
    <div className={`${bg} backdrop-blur-md rounded-2xl p-4 border border-white/70 shadow-md hover:shadow-lg transition-all`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-gray-700 truncate">{title}</p>
          {titleTe && <p className="text-[11px] text-gray-500 truncate mb-1">{titleTe}</p>}
          <p className={`text-lg sm:text-xl font-bold ${color} truncate`}>{value}</p>
          {subtitle && <p className="text-xs text-gray-600 mt-0.5">{subtitle}</p>}
        </div>
        <div className="p-2.5 rounded-xl bg-white/90 shadow-sm flex-shrink-0 border border-green-100/80">
          <Icon className={`w-5 h-5 ${color}`} />
        </div>
      </div>
    </div>
  )
}

function QuickAction({ label, labelTe, icon: Icon, color, onClick }: { label: string; labelTe: string; icon: React.ElementType; color: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1.5 p-3.5 rounded-2xl border backdrop-blur-md shadow-sm ${color} hover:shadow-md transition-all active:scale-95`}>
      <Icon className="w-6 h-6" />
      <span className="text-xs font-bold text-center leading-tight">{label}</span>
      <span className="text-[10px] opacity-80 text-center leading-tight">{labelTe}</span>
    </button>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [chartData, setChartData] = useState<any[]>([])
  const [monthlyData, setMonthlyData] = useState<any[]>([])
  const [customerPaymentData, setCustomerPaymentData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [s, daily, monthly, custPay] = await Promise.all([
          reportService.getDashboardStats(),
          reportService.getDailyChartData(7),
          reportService.getMonthlyChartData(6),
          reportService.getCustomerPaymentChartData(6),
        ])
        setStats(s)
        setChartData(daily)
        setMonthlyData(monthly)
        setCustomerPaymentData(custPay)
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    load()
  }, [])

  const month = getCurrentMonth()

  return (
    <div
      className="min-h-full relative -mb-20 md:-mb-6"
      style={{
        backgroundImage: `url(${dairyBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Subtle white & light-green transparent overlay for clear readability */}
      <div className="min-h-full pb-20 md:pb-6 bg-gradient-to-br from-white/75 via-green-50/70 to-emerald-50/80">
        {loading ? (
          <LoadingSpinner text="Loading dashboard..." />
        ) : (
          <div className="p-4 sm:p-5 space-y-5 max-w-6xl mx-auto">
            {/* Welcome banner */}
            <div className="bg-gradient-to-r from-green-600/95 to-emerald-500/90 backdrop-blur-md rounded-2xl p-5 text-white shadow-lg border border-white/30">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-white/20 rounded-xl flex items-center justify-center border border-white/25">
                    <Milk className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg leading-tight">Smart Milk Business</h2>
                    <p className="text-green-50 text-sm">{formatMonth(month)} · {new Date().toLocaleDateString('en-IN', { weekday: 'long' })}</p>
                  </div>
                </div>
                <span className="text-xs bg-white/20 border border-white/25 px-3 py-1 rounded-full font-semibold">Offline Ready</span>
              </div>
            </div>

            {/* Stats grid */}
            {stats && (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <StatCard title="Total Customers" titleTe="మొత్తం కస్టమర్లు" value={stats.totalCustomers} subtitle={`${stats.activeCustomers} active`} icon={Users} color="text-blue-700" bg="bg-white/80" />
                  <StatCard title="Today Present" titleTe="ఈ రోజు హాజరు" value={stats.todayPresent} subtitle={`${stats.todayAbsent} absent`} icon={CalendarCheck} color="text-green-700" bg="bg-green-50/80" />
                  <StatCard title="Today Absent" titleTe="ఈ రోజు గైర్హాజరు" value={stats.todayAbsent} icon={CalendarX} color="text-red-600" bg="bg-white/80" />
                  <StatCard title="Milk Delivered" titleTe="ఈ రోజు పాలు" value={formatLitres(stats.todayMilkDelivered)} subtitle="Today" icon={Droplets} color="text-cyan-700" bg="bg-white/80" />
                  <StatCard title="Today's Income" titleTe="ఈ రోజు బిల్లు" value={formatCurrency(stats.todayIncome)} icon={IndianRupee} color="text-green-700" bg="bg-green-50/80" />
                  <StatCard title="Monthly Income" titleTe="నెలవారీ బిల్లు" value={formatCurrency(stats.monthlyIncome)} subtitle={formatMonth(month)} icon={TrendingUp} color="text-purple-700" bg="bg-white/80" />
                  <StatCard title="Payments Received" titleTe="వసూలైన మొత్తం" value={formatCurrency(stats.totalPaymentsReceived)} icon={Wallet} color="text-teal-700" bg="bg-green-50/80" />
                  <StatCard title="Pending Payments" titleTe="రావలసిన బకాయి" value={formatCurrency(stats.pendingPayments)} subtitle="Outstanding" icon={AlertCircle} color="text-orange-700" bg="bg-white/80" />
                </div>

                {/* Quick Actions */}
                <div className="bg-white/65 backdrop-blur-md rounded-2xl p-4 border border-white/70 shadow-sm">
                  <h3 className="font-bold text-gray-800 mb-3">Quick Actions · త్వరిత చర్యలు</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <QuickAction label="Add Customer" labelTe="కస్టమర్‌ను చేర్చండి" icon={Plus} color="border-green-200/80 bg-green-50/85 hover:bg-green-100/90 text-green-800" onClick={() => navigate('/customers?add=1')} />
                    <QuickAction label="Daily Attendance" labelTe="రోజువారీ హాజరు" icon={CalendarCheck} color="border-blue-200/80 bg-white/85 hover:bg-blue-50/90 text-blue-700" onClick={() => navigate('/attendance')} />
                    <QuickAction label="Customer List" labelTe="కస్టమర్ల జాబితా" icon={Users} color="border-cyan-200/80 bg-white/85 hover:bg-cyan-50/90 text-cyan-700" onClick={() => navigate('/customers')} />
                    <QuickAction label="Payments" labelTe="చెల్లింపులు" icon={IndianRupee} color="border-purple-200/80 bg-white/85 hover:bg-purple-50/90 text-purple-700" onClick={() => navigate('/payments')} />
                    <QuickAction label="Database" labelTe="డేటాబేస్" icon={Database} color="border-gray-200/80 bg-white/85 hover:bg-gray-50/95 text-gray-700" onClick={() => navigate('/database')} />
                    <QuickAction label="Excel Export" labelTe="ఎక్సెల్ ఎక్స్‌పోర్ట్" icon={FileSpreadsheet} color="border-emerald-200/80 bg-emerald-50/85 hover:bg-emerald-100/90 text-emerald-800" onClick={() => navigate('/export')} />
                    <QuickAction label="Reports" labelTe="నివేదికలు" icon={BarChart3} color="border-orange-200/80 bg-white/85 hover:bg-orange-50/90 text-orange-700" onClick={() => navigate('/reports')} />
                    <QuickAction label="AI Assistant" labelTe="AI సహాయకుడు" icon={Bot} color="border-violet-200/80 bg-white/85 hover:bg-violet-50/90 text-violet-700" onClick={() => navigate('/ai')} />
                  </div>
                </div>
              </>
            )}

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Daily Delivery Chart */}
              {chartData.length > 0 && (
                <div className="bg-white/82 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/70">
                  <h3 className="font-bold text-gray-800 mb-4">Daily Delivery Chart (7 Days)</h3>
                  <ResponsiveContainer width="100%" height={190}>
                    <AreaChart data={chartData} margin={{ top: 0, right: 0, left: -15, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: any, name: any) => [name === 'Income' ? formatCurrency(Number(v)) : `${v} L`, name]} />
                      <Area type="monotone" dataKey="income" stroke="#16a34a" fill="url(#colorIncome)" strokeWidth={2} name="Income" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Monthly Income Chart */}
              {monthlyData.length > 0 && (
                <div className="bg-white/82 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/70">
                  <h3 className="font-bold text-gray-800 mb-4">Monthly Income Chart (6 Months)</h3>
                  <ResponsiveContainer width="100%" height={190}>
                    <BarChart data={monthlyData} margin={{ top: 0, right: 0, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
                      <Bar dataKey="income" fill="#16a34a" radius={[4, 4, 0, 0]} name="Delivery Amount" />
                      <Bar dataKey="received" fill="#0ea5e9" radius={[4, 4, 0, 0]} name="Payments Received" />
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="flex gap-4 mt-2 justify-center">
                    <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-green-600" /><span className="text-xs text-gray-600">Delivery Amount</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-sky-500" /><span className="text-xs text-gray-600">Payments Received</span></div>
                  </div>
                </div>
              )}
            </div>

            {/* Customer Payment Chart */}
            <div className="bg-white/82 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/70">
              <h3 className="font-bold text-gray-800 mb-1">Customer Payment Chart · కస్టమర్ చెల్లింపులు</h3>
              <p className="text-xs text-gray-500 mb-4">Paid vs Pending balance per customer</p>
              {customerPaymentData.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">Mark attendance or record payments to view customer payment breakdown.</p>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={customerPaymentData} margin={{ top: 0, right: 10, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
                      <Bar dataKey="paid" fill="#16a34a" radius={[4, 4, 0, 0]} name="Paid" />
                      <Bar dataKey="pending" fill="#f97316" radius={[4, 4, 0, 0]} name="Pending" />
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="flex gap-4 mt-2 justify-center">
                    <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-green-600" /><span className="text-xs text-gray-600">Paid</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-orange-500" /><span className="text-xs text-gray-600">Pending Due</span></div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
