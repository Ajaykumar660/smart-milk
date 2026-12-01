import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Edit2, Trash2, Phone, MapPin, Calendar, Droplets, IndianRupee, TrendingUp } from 'lucide-react'
import { customerService } from '../services/customerService'
import { paymentService } from '../services/paymentService'
import { attendanceService } from '../services/attendanceService'
import { reportService } from '../services/reportService'
import Modal from '../components/common/Modal'
import ConfirmDialog from '../components/common/ConfirmDialog'
import CustomerForm from '../components/customers/CustomerForm'
import PaymentForm from '../components/payments/PaymentForm'
import LoadingSpinner from '../components/common/LoadingSpinner'
import { formatCurrency, formatDate, formatMonth } from '../utils/formatters'
import { getCurrentMonth } from '../utils/calculations'
import type { Customer, DailyDelivery, Payment } from '../types'

export default function CustomerProfile() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [deliveries, setDeliveries] = useState<DailyDelivery[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [summary, setSummary] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showEdit, setShowEdit] = useState(false)
  const [showPayment, setShowPayment] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const month = getCurrentMonth()

  useEffect(() => { if (id) load(id) }, [id])

  async function load(cid: string) {
    setLoading(true)
    try {
      const [c, d, p, s] = await Promise.all([
        customerService.getById(cid),
        attendanceService.getByCustomer(cid),
        paymentService.getByCustomer(cid),
        reportService.getCustomerSummary(cid, month),
      ])
      setCustomer(c || null)
      setDeliveries(d.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30))
      setPayments(p.sort((a, b) => b.date.localeCompare(a.date)))
      setSummary(s)
    } finally { setLoading(false) }
  }

  async function handleDelete() {
    if (!id) return
    await customerService.delete(id)
    navigate('/customers')
  }

  if (loading) return <LoadingSpinner text="Loading customer..." />
  if (!customer) return <div className="p-8 text-center text-gray-500">Customer not found</div>

  return (
    <div className="p-4 space-y-4">
      {/* Back button */}
      <button onClick={() => navigate('/customers')} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Customers
      </button>

      {/* Profile card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-green-600 to-green-500 p-5 text-white">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center text-2xl font-bold">
              {customer.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="font-bold text-xl">{customer.name}</h2>
              <p className="text-green-100 text-sm flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{customer.mobile}</p>
              <span className={`mt-1 inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${customer.isActive ? 'bg-white/20' : 'bg-white/10 opacity-70'}`}>
                {customer.isActive ? '✓ Active' : '✗ Inactive'}
              </span>
            </div>
          </div>
        </div>
        <div className="p-4 space-y-2 text-sm">
          {customer.address && <p className="flex items-center gap-2 text-gray-600"><MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />{customer.address}</p>}
          <p className="flex items-center gap-2 text-gray-600"><Calendar className="w-4 h-4 text-gray-400" />Joined: {formatDate(customer.joiningDate)}</p>
          <p className="flex items-center gap-2 text-gray-600"><Droplets className="w-4 h-4 text-green-500" />{customer.dailyQuantity} L/day × {formatCurrency(customer.pricePerLitre)}/L = <span className="font-bold text-green-700">{formatCurrency(customer.dailyCost)}/day</span></p>
        </div>
        <div className="flex border-t border-gray-100">
          <button onClick={() => setShowEdit(true)} className="flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium text-blue-600 hover:bg-blue-50 transition-colors">
            <Edit2 className="w-4 h-4" /> Edit
          </button>
          <div className="w-px bg-gray-100" />
          <button onClick={() => setShowPayment(true)} className="flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium text-green-600 hover:bg-green-50 transition-colors">
            <IndianRupee className="w-4 h-4" /> Add Payment
          </button>
          <div className="w-px bg-gray-100" />
          <button onClick={() => setShowDelete(true)} className="flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors">
            <Trash2 className="w-4 h-4" /> Delete
          </button>
        </div>
      </div>

      {/* This month summary */}
      {summary && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-green-600" />{formatMonth(month)} Summary</h3>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Present Days', value: summary.totalDeliveryDays, color: 'text-green-700' },
              { label: 'Absent Days', value: summary.totalAbsentDays, color: 'text-red-600' },
              { label: 'Total Litres', value: `${summary.totalLitres}L`, color: 'text-cyan-700' },
              { label: 'Delivery Amount', value: formatCurrency(summary.totalDeliveryAmount), color: 'text-purple-700' },
              { label: 'Amount Paid', value: formatCurrency(summary.totalPaid), color: 'text-teal-700' },
              { label: 'Total Due (All)', value: formatCurrency(summary.overallPending), color: summary.overallPending > 0 ? 'text-orange-700' : 'text-green-700' },
            ].map(s => (
              <div key={s.label} className="bg-gray-50 rounded-xl p-3 text-center">
                <p className={`font-bold text-sm ${s.color}`}>{s.value}</p>
                <p className="text-xs text-gray-500 mt-0.5 leading-tight">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent deliveries */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <h3 className="font-bold text-gray-800 mb-3">Delivery History (Last 30)</h3>
        {deliveries.length === 0 ? <p className="text-sm text-gray-400 text-center py-4">No delivery records yet</p> : (
          <div className="space-y-1.5">
            {deliveries.map(d => (
              <div key={d.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-2.5">
                  <div className={`w-2 h-2 rounded-full ${d.isPresent ? 'bg-green-500' : 'bg-red-400'}`} />
                  <div>
                    <p className="text-xs font-medium text-gray-800">{formatDate(d.date)}</p>
                    <p className="text-xs text-gray-400">{d.isPresent ? `${d.quantity}L` : 'Absent'}</p>
                  </div>
                </div>
                <span className={`text-xs font-semibold ${d.isPresent ? 'text-green-700' : 'text-gray-400'}`}>
                  {d.isPresent ? formatCurrency(d.amount) : '—'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment history */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <h3 className="font-bold text-gray-800 mb-3">Payment History</h3>
        {payments.length === 0 ? <p className="text-sm text-gray-400 text-center py-4">No payments recorded</p> : (
          <div className="space-y-1.5">
            {payments.map(p => (
              <div key={p.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-xs font-medium text-gray-800">{formatDate(p.date)}</p>
                  <p className="text-xs text-gray-400 capitalize">{p.method}{p.note ? ` · ${p.note}` : ''}</p>
                </div>
                <span className="text-sm font-bold text-green-700">{formatCurrency(p.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Customer">
        <CustomerForm customer={customer} onSave={async (data) => {
          await customerService.update(customer.id, data)
          setShowEdit(false)
          load(customer.id)
        }} onCancel={() => setShowEdit(false)} />
      </Modal>

      <Modal isOpen={showPayment} onClose={() => setShowPayment(false)} title="Record Payment">
        <PaymentForm customerId={customer.id} customerName={customer.name} pendingBalance={summary?.overallPending} onSave={async (data) => {
          await paymentService.add(data)
          setShowPayment(false)
          load(customer.id)
        }} onCancel={() => setShowPayment(false)} />
      </Modal>

      <ConfirmDialog isOpen={showDelete} title="Delete Customer" message={`Delete ${customer.name}? All delivery and payment records will be permanently removed.`} confirmLabel="Delete" onConfirm={handleDelete} onCancel={() => setShowDelete(false)} danger />
    </div>
  )
}
