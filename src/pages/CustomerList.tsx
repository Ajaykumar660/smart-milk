import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Edit2, Trash2, UserCheck, UserX, ChevronRight, Phone, MapPin } from 'lucide-react'
import { customerService } from '../services/customerService'
import SearchBar from '../components/common/SearchBar'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Modal from '../components/common/Modal'
import LoadingSpinner from '../components/common/LoadingSpinner'
import CustomerForm from '../components/customers/CustomerForm'
import type { Customer } from '../types'
import { formatCurrency } from '../utils/formatters'

export default function CustomerList() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(searchParams.get('add') === '1')
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all')

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try { setCustomers(await customerService.getAll()) }
    finally { setLoading(false) }
  }

  async function handleDelete() {
    if (!deleteId) return
    await customerService.delete(deleteId)
    setDeleteId(null)
    load()
  }

  async function handleToggle(id: string) {
    await customerService.toggleActive(id)
    load()
  }

  const filtered = customers.filter(c => {
    const matchSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.mobile.includes(search)
    const matchFilter = filterActive === 'all' || (filterActive === 'active' ? c.isActive : !c.isActive)
    return matchSearch && matchFilter
  })

  const totalActive = customers.filter(c => c.isActive).length

  return (
    <div className="p-4 space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total', value: customers.length, color: 'text-gray-800' },
          { label: 'Active', value: totalActive, color: 'text-green-700' },
          { label: 'Inactive', value: customers.length - totalActive, color: 'text-red-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl p-3 text-center shadow-sm border border-gray-100">
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Search & Add */}
      <div className="flex gap-2">
        <div className="flex-1"><SearchBar value={search} onChange={setSearch} placeholder="Search by name or phone..." /></div>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-1.5 px-4 py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 active:scale-95 transition-all shadow-sm whitespace-nowrap">
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(['all', 'active', 'inactive'] as const).map(f => (
          <button key={f} onClick={() => setFilterActive(f)} className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${filterActive === f ? 'bg-green-600 text-white' : 'bg-white text-gray-500 border border-gray-200'}`}>
            {f}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? <LoadingSpinner text="Loading customers..." /> : (
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <p className="text-lg">No customers found</p>
              <p className="text-sm mt-1">Add your first customer to get started</p>
            </div>
          ) : filtered.map(c => (
            <div key={c.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => navigate(`/customers/${c.id}`)}>
                {/* Avatar */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm flex-shrink-0 ${c.isActive ? 'bg-green-500' : 'bg-gray-400'}`}>
                  {c.name.charAt(0).toUpperCase()}
                </div>
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-gray-900 truncate">{c.name}</p>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{c.mobile}</span>
                    <span className="font-medium text-green-700">{c.dailyQuantity}L · {formatCurrency(c.pricePerLitre)}/L</span>
                  </div>
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3" />{c.address || 'No address'}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
              </div>
              {/* Actions */}
              <div className="flex border-t border-gray-100">
                <button onClick={() => setEditCustomer(c)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-blue-600 hover:bg-blue-50 transition-colors">
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
                <div className="w-px bg-gray-100" />
                <button onClick={() => handleToggle(c.id)} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors ${c.isActive ? 'text-orange-600 hover:bg-orange-50' : 'text-green-600 hover:bg-green-50'}`}>
                  {c.isActive ? <><UserX className="w-3.5 h-3.5" /> Deactivate</> : <><UserCheck className="w-3.5 h-3.5" /> Activate</>}
                </button>
                <div className="w-px bg-gray-100" />
                <button onClick={() => setDeleteId(c.id)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      <Modal isOpen={showAdd} onClose={() => { setShowAdd(false); setSearchParams({}) }} title="Add New Customer">
        <CustomerForm onSave={async (data) => {
          await customerService.add(data)
          setShowAdd(false)
          setSearchParams({})
          load()
        }} onCancel={() => { setShowAdd(false); setSearchParams({}) }} />
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editCustomer} onClose={() => setEditCustomer(null)} title="Edit Customer">
        {editCustomer && <CustomerForm customer={editCustomer} onSave={async (data) => {
          await customerService.update(editCustomer.id, data)
          setEditCustomer(null)
          load()
        }} onCancel={() => setEditCustomer(null)} />}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog isOpen={!!deleteId} title="Delete Customer" message="Are you sure? This will permanently delete this customer and all their records." confirmLabel="Delete" onConfirm={handleDelete} onCancel={() => setDeleteId(null)} danger />
    </div>
  )
}
