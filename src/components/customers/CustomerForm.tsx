import { useState } from 'react'
import type { Customer } from '../../types'
import { validateName, validatePhone, validateQuantity, validatePrice } from '../../utils/validators'
import { calculateDailyCost, getCurrentDate } from '../../utils/calculations'
import { formatCurrency } from '../../utils/formatters'

interface Props {
  customer?: Customer
  onSave: (data: Omit<Customer, 'id' | 'dailyCost' | 'createdAt' | 'updatedAt'>) => Promise<void>
  onCancel: () => void
}

interface FieldProps {
  label: string
  value: string
  onChange: (val: string) => void
  error?: string
  type?: string
  placeholder?: string
}

function FormField({ label, value, onChange, error, type = 'text', placeholder = '' }: FieldProps) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all ${error ? 'border-red-400 bg-red-50' : 'border-gray-200 bg-white'}`}
      />
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  )
}

export default function CustomerForm({ customer, onSave, onCancel }: Props) {
  const [form, setForm] = useState({
    name: customer?.name || '',
    mobile: customer?.mobile || '',
    address: customer?.address || '',
    dailyQuantity: customer?.dailyQuantity?.toString() || '1',
    pricePerLitre: customer?.pricePerLitre?.toString() || '50',
    joiningDate: customer?.joiningDate || getCurrentDate(),
    isActive: customer?.isActive ?? true,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const qty = parseFloat(form.dailyQuantity) || 0
  const price = parseFloat(form.pricePerLitre) || 0
  const dailyCost = calculateDailyCost(qty, price)

  function set(field: string, value: string | boolean) {
    setForm(f => ({ ...f, [field]: value }))
    if (errors[field]) setErrors(e => ({ ...e, [field]: '' }))
  }

  function validate() {
    const e: Record<string, string> = {}
    if (!validateName(form.name)) e.name = 'Name must be at least 2 characters'
    if (!validatePhone(form.mobile)) e.mobile = 'Enter valid 10-digit mobile number'
    if (!validateQuantity(qty)) e.dailyQuantity = 'Quantity must be between 0.1 and 100'
    if (!validatePrice(price)) e.pricePerLitre = 'Price must be between 1 and 10000'
    if (!form.joiningDate) e.joiningDate = 'Joining date is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)
    try {
      await onSave({
        name: form.name.trim(),
        mobile: form.mobile.trim(),
        address: form.address.trim(),
        dailyQuantity: qty,
        pricePerLitre: price,
        joiningDate: form.joiningDate,
        isActive: form.isActive,
      })
    } finally { setSaving(false) }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField
        label="Customer Name / కస్టమర్ పేరు *"
        value={form.name}
        onChange={v => set('name', v)}
        error={errors.name}
        placeholder="e.g., Ravi Kumar"
      />
      <FormField
        label="Mobile Number / మొబైల్ నంబర్ *"
        value={form.mobile}
        onChange={v => set('mobile', v)}
        error={errors.mobile}
        type="tel"
        placeholder="e.g., 9876543210"
      />
      <FormField
        label="Address / చిరునామా"
        value={form.address}
        onChange={v => set('address', v)}
        error={errors.address}
        placeholder="e.g., Door No 1-2-3, Village"
      />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Daily Quantity (L) / పాల పరిమాణం *</label>
          <input
            type="number"
            value={form.dailyQuantity}
            onChange={e => set('dailyQuantity', e.target.value)}
            step="0.5"
            min="0.5"
            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 ${errors.dailyQuantity ? 'border-red-400 bg-red-50' : 'border-gray-200'}`}
          />
          {errors.dailyQuantity && <p className="text-xs text-red-600 mt-1">{errors.dailyQuantity}</p>}
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Price / Litre (₹) / ధర *</label>
          <input
            type="number"
            value={form.pricePerLitre}
            onChange={e => set('pricePerLitre', e.target.value)}
            step="1"
            min="1"
            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 ${errors.pricePerLitre ? 'border-red-400 bg-red-50' : 'border-gray-200'}`}
          />
          {errors.pricePerLitre && <p className="text-xs text-red-600 mt-1">{errors.pricePerLitre}</p>}
        </div>
      </div>

      {/* Daily cost preview */}
      {qty > 0 && price > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3">
          <p className="text-sm font-semibold text-green-800">Daily Cost: {formatCurrency(dailyCost)}</p>
          <p className="text-xs text-green-600 mt-0.5">{qty}L × {formatCurrency(price)}/L = {formatCurrency(dailyCost)}/day</p>
        </div>
      )}

      <FormField
        label="Joining Date / చేరిన తేదీ *"
        value={form.joiningDate}
        onChange={v => set('joiningDate', v)}
        error={errors.joiningDate}
        type="date"
      />

      <div className="flex items-center gap-3">
        <button type="button" onClick={() => set('isActive', !form.isActive)} className={`w-12 h-6 rounded-full transition-colors ${form.isActive ? 'bg-green-500' : 'bg-gray-300'}`}>
          <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform mx-0.5 ${form.isActive ? 'translate-x-6' : 'translate-x-0'}`} />
        </button>
        <span className="text-sm font-medium text-gray-700">{form.isActive ? 'Active / చురుకైన' : 'Inactive / నిష్క్రియ'}</span>
      </div>

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="flex-1 py-3 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors shadow-sm">
          {saving ? 'Saving...' : (customer ? 'Update Customer' : 'Add Customer')}
        </button>
      </div>
    </form>
  )
}
