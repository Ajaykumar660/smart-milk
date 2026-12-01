import { getCurrentDate } from '../../utils/calculations'
import { PAYMENT_METHODS } from '../../utils/constants'
import { useState } from 'react'
import type { Payment } from '../../types'

interface Props {
  customerId: string
  customerName: string
  pendingBalance?: number
  onSave: (data: Omit<Payment, 'id' | 'createdAt'>) => Promise<void>
  onCancel: () => void
}

export default function PaymentForm({ customerId, customerName, pendingBalance, onSave, onCancel }: Props) {
  const [form, setForm] = useState({
    date: getCurrentDate(),
    amount: pendingBalance?.toFixed(2) || '',
    method: 'cash' as Payment['method'],
    note: '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function set(field: string, value: string) { setForm(f => ({ ...f, [field]: value })); setError('') }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const amount = parseFloat(form.amount)
    if (!amount || amount <= 0) { setError('Please enter a valid payment amount'); return }
    setSaving(true)
    try {
      await onSave({
        customerId,
        date: form.date,
        amount,
        method: form.method,
        note: form.note.trim(),
      })
    } finally { setSaving(false) }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-green-50 border border-green-200 rounded-xl p-3">
        <p className="text-sm font-semibold text-green-800">Customer: {customerName}</p>
        {pendingBalance !== undefined && (
          <p className="text-xs text-green-600 mt-0.5">Pending Balance: ₹{pendingBalance.toFixed(2)}</p>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1">Payment Date *</label>
        <input type="date" value={form.date} onChange={e => set('date', e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1">Amount (₹) *</label>
        <input type="number" value={form.amount} onChange={e => set('amount', e.target.value)}
          step="0.01" min="1" placeholder="Enter payment amount"
          className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 ${error ? 'border-red-400 bg-red-50' : 'border-gray-200'}`} />
        {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1">Payment Method *</label>
        <div className="grid grid-cols-2 gap-2">
          {PAYMENT_METHODS.map(m => (
            <button key={m.value} type="button" onClick={() => set('method', m.value)}
              className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors ${form.method === m.value ? 'bg-green-600 text-white border-green-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1">Note (optional)</label>
        <input type="text" value={form.note} onChange={e => set('note', e.target.value)}
          placeholder="e.g., Monthly payment"
          className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
      </div>

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
        <button type="submit" disabled={saving} className="flex-1 py-3 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors shadow-sm">
          {saving ? 'Saving...' : 'Save Payment'}
        </button>
      </div>
    </form>
  )
}
