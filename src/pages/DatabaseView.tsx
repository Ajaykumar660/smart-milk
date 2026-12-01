import { useEffect, useState, useMemo } from 'react'
import { Database, RefreshCw, Search, Trash2, Eye, Edit2, ArrowUpDown, Filter } from 'lucide-react'
import { customerService } from '../services/customerService'
import { paymentService } from '../services/paymentService'
import { attendanceService } from '../services/attendanceService'
import { settingsQueries, summaryQueries } from '../db/queries'
import { dbGetAll, getDatabaseEngine } from '../db/database'
import { STORES } from '../db/schema'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Modal from '../components/common/Modal'
import LoadingSpinner from '../components/common/LoadingSpinner'
import { formatDate, formatCurrency } from '../utils/formatters'

type TableName = 'customers' | 'deliveries' | 'payments' | 'summaries' | 'settings'

const TABLES: { key: TableName; label: string; dbName: string }[] = [
  { key: 'customers', label: 'Customers', dbName: 'Customers' },
  { key: 'deliveries', label: 'Daily Deliveries', dbName: 'Daily_Deliveries' },
  { key: 'payments', label: 'Payments', dbName: 'Payments' },
  { key: 'summaries', label: 'Monthly Summaries', dbName: 'Monthly_Summaries' },
  { key: 'settings', label: 'App Settings', dbName: 'App_Settings' },
]

export default function DatabaseView() {
  const [activeTable, setActiveTable] = useState<TableName>('customers')
  const [data, setData] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [filterValue, setFilterValue] = useState('all')
  const [sortCol, setSortCol] = useState<string>('')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [loading, setLoading] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [viewRecord, setViewRecord] = useState<any | null>(null)
  const [editRecord, setEditRecord] = useState<any | null>(null)
  const [editForm, setEditForm] = useState<Record<string, any>>({})
  const [counts, setCounts] = useState<Record<string, number>>({})

  useEffect(() => { loadAllCounts() }, [])
  useEffect(() => {
    setFilterValue('all')
    setSortCol('')
    loadTable(activeTable)
  }, [activeTable])

  async function loadAllCounts() {
    const [c, allD, p, s, st] = await Promise.all([
      customerService.getAll(),
      dbGetAll(STORES.DAILY_DELIVERIES),
      paymentService.getAll(),
      summaryQueries.getAll(),
      settingsQueries.getAll(),
    ])
    setCounts({
      customers: c.length,
      deliveries: allD.length,
      payments: p.length,
      summaries: s.length,
      settings: st.length,
    })
  }

  async function loadTable(table: TableName) {
    setLoading(true)
    setSearch('')
    try {
      let rows: any[] = []
      switch (table) {
        case 'customers': rows = await customerService.getAll(); break
        case 'deliveries': rows = await dbGetAll(STORES.DAILY_DELIVERIES); break
        case 'payments': rows = await paymentService.getAll(); break
        case 'summaries': rows = await summaryQueries.getAll(); break
        case 'settings': rows = await settingsQueries.getAll(); break
      }
      setData(rows)
    } finally { setLoading(false) }
  }

  async function handleDelete() {
    if (!deleteId) return
    switch (activeTable) {
      case 'customers': await customerService.delete(deleteId); break
      case 'deliveries': await attendanceService.deleteDelivery(deleteId); break
      case 'payments': await paymentService.delete(deleteId); break
      case 'summaries': await summaryQueries.delete(deleteId); break
      case 'settings': await settingsQueries.delete(deleteId); break
    }
    setDeleteId(null)
    await loadTable(activeTable)
    await loadAllCounts()
  }

  function startEdit(row: any) {
    setEditRecord(row)
    setEditForm({ ...row })
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editRecord) return
    switch (activeTable) {
      case 'customers':
        await customerService.update(editRecord.id, {
          name: String(editForm.name),
          mobile: String(editForm.mobile),
          address: String(editForm.address ?? ''),
          dailyQuantity: Number(editForm.dailyQuantity),
          pricePerLitre: Number(editForm.pricePerLitre),
          isActive: Boolean(editForm.isActive),
        })
        break
      case 'deliveries':
        await attendanceService.updateDelivery(editRecord.id, {
          isPresent: Boolean(editForm.isPresent),
          quantity: Number(editForm.quantity),
          pricePerLitre: Number(editForm.pricePerLitre),
        })
        break
      case 'payments':
        await paymentService.update(editRecord.id, {
          date: String(editForm.date),
          amount: Number(editForm.amount),
          method: editForm.method,
          note: String(editForm.note ?? ''),
        })
        break
      case 'settings':
        await settingsQueries.set({
          key: String(editForm.key),
          value: String(editForm.value ?? ''),
          updatedAt: new Date().toISOString(),
        })
        break
      default:
        break
    }
    setEditRecord(null)
    await loadTable(activeTable)
    await loadAllCounts()
  }

  const filterOptions = useMemo(() => {
    if (activeTable === 'customers') return [
      { value: 'all', label: 'All Status' },
      { value: 'active', label: 'Active' },
      { value: 'inactive', label: 'Inactive' },
    ]
    if (activeTable === 'deliveries') return [
      { value: 'all', label: 'All Attendance' },
      { value: 'present', label: 'Present' },
      { value: 'absent', label: 'Absent' },
    ]
    if (activeTable === 'payments') return [
      { value: 'all', label: 'All Methods' },
      { value: 'cash', label: 'Cash' },
      { value: 'upi', label: 'UPI' },
      { value: 'bank', label: 'Bank' },
      { value: 'other', label: 'Other' },
    ]
    return []
  }, [activeTable])

  const filteredAndSorted = useMemo(() => {
    const filtered = data.filter(row => {
      const matchSearch = !search || JSON.stringify(row).toLowerCase().includes(search.toLowerCase())
      if (!matchSearch) return false
      if (filterValue === 'all') return true
      if (activeTable === 'customers') return filterValue === 'active' ? row.isActive : !row.isActive
      if (activeTable === 'deliveries') return filterValue === 'present' ? row.isPresent : !row.isPresent
      if (activeTable === 'payments') return row.method === filterValue
      return true
    })

    if (!sortCol) return filtered
    return [...filtered].sort((a, b) => {
      const av = a[sortCol]
      const bv = b[sortCol]
      if (av === bv) return 0
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av
      }
      const cmp = String(av ?? '').localeCompare(String(bv ?? ''))
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [data, search, filterValue, activeTable, sortCol, sortDir])

  function toggleSort(col: string) {
    if (sortCol === col) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortCol(col)
      setSortDir('asc')
    }
  }

  function renderCell(key: string, value: any): string {
    if (value === null || value === undefined) return '—'
    if (typeof value === 'boolean') return value ? '✓ Yes' : '✗ No'
    if (key.includes('amount') || key.includes('Cost') || key.includes('Amount') || key.includes('Price') || key.includes('price') || key.includes('Balance') || key.includes('Paid')) {
      return formatCurrency(Number(value))
    }
    if (key === 'date' || key === 'joiningDate') return formatDate(String(value))
    if (key.includes('At') || key.includes('time')) return new Date(value).toLocaleDateString('en-IN')
    if (typeof value === 'number') return value.toString()
    return String(value).slice(0, 60)
  }

  const columns = data.length > 0 ? Object.keys(data[0]).filter(k => !['updatedAt'].includes(k)) : []
  const canEdit = activeTable !== 'summaries'

  return (
    <div className="p-4 space-y-4 max-w-6xl mx-auto">
      <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-2.5 text-xs text-green-800">
        <span className="font-semibold">Local Database Engine: {getDatabaseEngine() === 'sqlite' ? 'SQLite (Android)' : 'IndexedDB (Web/Desktop)'}</span>
        <span>5 Core Tables Active</span>
      </div>

      {/* Table selector */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
        {TABLES.map(t => (
          <button key={t.key} onClick={() => setActiveTable(t.key)}
            className={`p-3 rounded-xl border text-left transition-all ${activeTable === t.key ? 'bg-green-600 text-white border-green-600 shadow' : 'bg-white text-gray-700 border-gray-100 hover:border-green-200'}`}>
            <p className="font-semibold text-sm">{t.label}</p>
            <p className={`text-[11px] ${activeTable === t.key ? 'text-green-100' : 'text-gray-400'}`}>{t.dbName} · {counts[t.key] || 0}</p>
          </button>
        ))}
      </div>

      {/* Controls: Search + Filter + Refresh */}
      <div className="flex flex-wrap gap-2">
        <div className="flex-1 min-w-[180px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search records..."
            className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-500" />
        </div>
        {filterOptions.length > 0 && (
          <div className="relative flex items-center">
            <Filter className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
            <select value={filterValue} onChange={e => setFilterValue(e.target.value)}
              className="pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-500">
              {filterOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        )}
        <button onClick={() => { loadTable(activeTable); loadAllCounts() }} className="p-2.5 border border-gray-200 bg-white rounded-xl hover:bg-gray-50 transition-colors" aria-label="Refresh">
          <RefreshCw className="w-5 h-5 text-gray-600" />
        </button>
      </div>

      <p className="text-xs text-gray-500">Showing {filteredAndSorted.length} of {data.length} records (tap any column header to sort)</p>

      {/* Table */}
      {loading ? <LoadingSpinner text="Loading records..." /> : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {filteredAndSorted.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <Database className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No records found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {columns.map(col => (
                      <th key={col} onClick={() => toggleSort(col)}
                        className="text-left px-3 py-2.5 font-semibold text-gray-600 whitespace-nowrap cursor-pointer hover:bg-gray-100 select-none">
                        <span className="inline-flex items-center gap-1">
                          {col}
                          <ArrowUpDown className={`w-3 h-3 ${sortCol === col ? 'text-green-600' : 'text-gray-300'}`} />
                        </span>
                      </th>
                    ))}
                    <th className="px-3 py-2.5 text-right font-semibold text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSorted.map((row, i) => (
                    <tr key={row.id || row.key || i} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                      {columns.map(col => (
                        <td key={col} className="px-3 py-2.5 text-gray-700 whitespace-nowrap max-w-36 overflow-hidden text-ellipsis"
                          title={String(row[col])}>
                          {renderCell(col, row[col])}
                        </td>
                      ))}
                      <td className="px-3 py-2.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button onClick={() => setViewRecord(row)} className="p-1 hover:bg-gray-100 rounded-lg" title="View">
                            <Eye className="w-3.5 h-3.5 text-gray-500" />
                          </button>
                          {canEdit && (
                            <button onClick={() => startEdit(row)} className="p-1 hover:bg-blue-50 rounded-lg" title="Edit">
                              <Edit2 className="w-3.5 h-3.5 text-blue-500" />
                            </button>
                          )}
                          <button onClick={() => setDeleteId(row.id ?? row.key)} className="p-1 hover:bg-red-50 rounded-lg" title="Delete">
                            <Trash2 className="w-3.5 h-3.5 text-red-400" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* View Modal */}
      <Modal isOpen={!!viewRecord} onClose={() => setViewRecord(null)} title="Record Details">
        {viewRecord && (
          <div className="space-y-2 text-xs">
            {Object.entries(viewRecord).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-1.5 border-b border-gray-100">
                <span className="font-semibold text-gray-500">{k}</span>
                <span className="text-gray-900 text-right break-all">{String(v)}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editRecord} onClose={() => setEditRecord(null)} title="Edit Record">
        {editRecord && (
          <form onSubmit={handleSaveEdit} className="space-y-3 text-sm">
            {Object.keys(editForm).filter(k => !['id', 'key', 'customerId', 'createdAt', 'updatedAt', 'dailyCost', 'amount'].includes(k)).map(k => {
              const val = editForm[k]
              if (typeof val === 'boolean') {
                return (
                  <label key={k} className="flex items-center gap-2 py-1">
                    <input type="checkbox" checked={Boolean(val)} onChange={e => setEditForm(f => ({ ...f, [k]: e.target.checked }))} className="w-4 h-4 accent-green-600" />
                    <span className="font-medium text-gray-700">{k}</span>
                  </label>
                )
              }
              return (
                <div key={k}>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">{k}</label>
                  <input
                    type={typeof val === 'number' ? 'number' : 'text'}
                    step="any"
                    value={val ?? ''}
                    onChange={e => setEditForm(f => ({ ...f, [k]: typeof val === 'number' ? Number(e.target.value) : e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              )
            })}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setEditRecord(null)} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold">Cancel</button>
              <button type="submit" className="flex-1 py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold">Save Changes</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} title="Delete Record" message="Are you sure you want to delete this record?" confirmLabel="Delete" onConfirm={handleDelete} onCancel={() => setDeleteId(null)} danger />
    </div>
  )
}
