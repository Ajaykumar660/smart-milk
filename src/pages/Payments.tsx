import { useEffect, useState } from 'react'
import { Plus, IndianRupee, Trash2, Filter } from 'lucide-react'
import { paymentService } from '../services/paymentService'
import { customerService } from '../services/customerService'
import { reportService } from '../services/reportService'
import Modal from '../components/common/Modal'
import ConfirmDialog from '../components/common/ConfirmDialog'
import PaymentForm from '../components/payments/PaymentForm'
import SearchBar from '../components/common/SearchBar'
import LoadingSpinner from '../components/common/LoadingSpinner'
import { formatCurrency, formatDate } from '../utils/formatters'
import type { Payment, Customer } from '../types'

interface PaymentWithCustomer extends Payment { customerName: string; pendingBalance: number }

export default function Payments() {
  const [payments, setPayments] = useState<PaymentWithCustomer[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [pendingCustomers, setPendingCustomers] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'history' | 'pending'>('pending')
  const [totalReceived, setTotalReceived] = useState(0)
  const [totalPending, setTotalPending] = useState(0)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const [allPayments, allCustomers, pending] = await Promise.all([
        paymentService.getAll(),
        customerService.getAll(),
        reportService.getPendingCustomers(),
      ])
      const customerMap = new Map(allCustomers.map(c => [c.id, c]))
      const enriched: PaymentWithCustomer[] = allPayments
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(p => ({
          ...p,
          customerName: customerMap.get(p.customerId)?.name || 'Unknown',
          pendingBalance: 0,
        }))
      setPayments(enriched)
      setCustomers(allCustomers.filter(c => c.isActive))
      setPendingCustomers(pending)
      setTotalReceived(allPayments.reduce((s, p) => s + p.amount, 0))
      setTotalPending(pending.reduce((s: number, p: any) => s + p.pendingBalance, 0))
    } finally { setLoading(false) }
  }

  async function handleDelete() {
    if (!deleteId) return
    await paymentService.delete(deleteId)
    setDeleteId(null)
    load()
  }

  const selectedCustomer = customers.find(c => c.id === selectedCustomerId)
  const selectedPending = pendingCustomers.find(p => p.customer.id === selectedCustomerId)

  const filteredPayments = payments.filter(p =>
    !search || p.customerName.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-4 space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-green-50 rounded-2xl p-4 border border-green-100">
          <p className="text-xs text-gray-500 mb-1">Total Received</p>
          <p className="text-xl font-bold text-green-700">{formatCurrency(totalReceived)}</p>
        </div>
        <div className="bg-orange-50 rounded-2xl p-4 border border-orange-100">
          <p className="text-xs text-gray-500 mb-1">Total Pending</p>
          <p className="text-xl font-bold text-orange-600">{formatCurrency(totalPending)}</p>
        </div>
      </div>

      {/* Add payment button */}
      <button onClick={() => setShowAdd(true)} className="w-full flex items-center justify-center gap-2 py-3.5 bg-green-600 text-white rounded-2xl text-sm font-bold hover:bg-green-700 active:scale-95 transition-all shadow-sm">
        <Plus className="w-5 h-5" /> Record Payment
      </button>

      {/* Tabs */}
      <div className="flex gap-2 bg-gray-100 rounded-xl p-1">
        {(['pending', 'history'] as const).map(t => (
          <button key={t} onClick={() => setActiveTab(t)} className={`flex-1 py-2 rounded-lg text-sm font-semibold capitalize transition-colors ${activeTab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
            {t === 'pending' ? `Pending (${pendingCustomers.length})` : `History (${payments.length})`}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner text="Loading payments..." /> : (
        <>
          {/* Pending tab */}
          {activeTab === 'pending' && (
            <div className="space-y-2">
              {pendingCustomers.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <IndianRupee className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">All payments are up to date!</p>
                </div>
              ) : pendingCustomers.map((p: any) => (
                <div key={p.customer.id} className="bg-white rounded-2xl border border-orange-100 shadow-sm p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-semibold text-gray-900">{p.customer.name}</p>
                      <p className="text-xs text-gray-500">{p.customer.mobile}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-orange-600">{formatCurrency(p.pendingBalance)}</p>
                      <p className="text-xs text-gray-400">Pending</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs mb-3">
                    <div className="bg-gray-50 rounded-lg p-2">
                      <p className="font-semibold text-gray-800">{p.totalDeliveryDays}</p>
                      <p className="text-gray-400">Present</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2">
                      <p className="font-semibold text-gray-800">{formatCurrency(p.totalDeliveryAmount)}</p>
                      <p className="text-gray-400">Total Due</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2">
                      <p className="font-semibold text-gray-800">{formatCurrency(p.totalPaid)}</p>
                      <p className="text-gray-400">Paid</p>
                    </div>
                  </div>
                  <button onClick={() => { setSelectedCustomerId(p.customer.id); setShowAdd(true) }}
                    className="w-full py-2 bg-green-600 text-white rounded-xl text-xs font-semibold hover:bg-green-700 transition-colors">
                    Collect Payment
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* History tab */}
          {activeTab === 'history' && (
            <>
              <SearchBar value={search} onChange={setSearch} placeholder="Search by customer..." />
              <div className="space-y-2">
                {filteredPayments.length === 0 ? (
                  <div className="text-center py-16 text-gray-400">
                    <p className="font-medium">No payment records found</p>
                  </div>
                ) : filteredPayments.map(p => (
                  <div key={p.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <IndianRupee className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{p.customerName}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                        <span>{formatDate(p.date)}</span>
                        <span className="capitalize px-1.5 py-0.5 bg-gray-100 rounded">{p.method}</span>
                        {p.note && <span className="truncate">{p.note}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-base font-bold text-green-700">{formatCurrency(p.amount)}</span>
                      <button onClick={() => setDeleteId(p.id)} className="p-1.5 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {/* Add Payment Modal */}
      <Modal isOpen={showAdd} onClose={() => { setShowAdd(false); setSelectedCustomerId('') }} title="Record Payment">
        <div className="space-y-4">
          {!selectedCustomerId ? (
            <>
              <SearchBar value={search} onChange={setSearch} placeholder="Search customer..." />
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {customers.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase())).map(c => {
                  const pending = pendingCustomers.find((p: any) => p.customer.id === c.id)
                  return (
                    <button key={c.id} onClick={() => setSelectedCustomerId(c.id)}
                      className="w-full text-left p-3 border border-gray-100 rounded-xl hover:bg-green-50 hover:border-green-200 transition-colors flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{c.name}</p>
                        <p className="text-xs text-gray-500">{c.mobile}</p>
                      </div>
                      {pending && <span className="text-xs font-bold text-orange-600">{formatCurrency(pending.pendingBalance)} due</span>}
                    </button>
                  )
                })}
              </div>
            </>
          ) : selectedCustomer ? (
            <PaymentForm
              customerId={selectedCustomerId}
              customerName={selectedCustomer.name}
              pendingBalance={selectedPending?.pendingBalance}
              onSave={async (data) => {
                await paymentService.add(data)
                setShowAdd(false)
                setSelectedCustomerId('')
                load()
              }}
              onCancel={() => setSelectedCustomerId('')}
            />
          ) : null}
        </div>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} title="Delete Payment" message="Are you sure you want to delete this payment record?" confirmLabel="Delete" onConfirm={handleDelete} onCancel={() => setDeleteId(null)} danger />
    </div>
  )
}
