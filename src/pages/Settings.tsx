import { useEffect, useState } from 'react'
import { Save, Download, Upload, Trash2, Info, Bot, Database, Building2, CheckCircle, FileSpreadsheet } from 'lucide-react'
import { settingsQueries } from '../db/queries'
import { backupService } from '../services/backupService'
import { dbClear, getDatabaseEngine } from '../db/database'
import { STORES } from '../db/schema'
import ConfirmDialog from '../components/common/ConfirmDialog'
import { DEFAULT_SETTINGS } from '../utils/constants'
import type { AppSettings } from '../types'

interface SettingFieldProps {
  label: string
  value: string
  onChange: (val: string) => void
  type?: string
  placeholder?: string
}

function SettingField({ label, value, onChange, type = 'text', placeholder = '' }: SettingFieldProps) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
      />
    </div>
  )
}

export default function Settings() {
  const [settings, setSettings] = useState<Record<string, string>>({ ...DEFAULT_SETTINGS })
  const [saved, setSaved] = useState(false)
  const [importing, setImporting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [activeSection, setActiveSection] = useState<'business' | 'ai' | 'backup'>('business')

  useEffect(() => { loadSettings() }, [])

  async function loadSettings() {
    const all = await settingsQueries.getAll()
    const map: Record<string, string> = { ...DEFAULT_SETTINGS }
    all.forEach(s => { map[s.key] = s.value })
    setSettings(map)
  }

  async function saveSettings() {
    const now = new Date().toISOString()
    await Promise.all(
      Object.entries(settings).map(([key, value]) =>
        settingsQueries.set({ key, value, updatedAt: now } as AppSettings)
      )
    )
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function set(key: string, value: string) { setSettings(s => ({ ...s, [key]: value })) }

  async function handleExport() {
    setExporting(true)
    setStatusMsg(null)
    try {
      const file = await backupService.exportBackup()
      setStatusMsg(`✅ Backup saved: ${file}`)
    } catch (e) { setStatusMsg('❌ Export failed: ' + (e as Error).message) }
    finally { setExporting(false) }
  }

  async function handleImport(file: File) {
    setImporting(true)
    setStatusMsg(null)
    try {
      const counts = await backupService.importBackup(file)
      setStatusMsg(`✅ Backup restored (${counts.customers ?? 0} customers, ${counts.daily_deliveries ?? 0} deliveries, ${counts.payments ?? 0} payments).`)
    } catch (e) { setStatusMsg('❌ Import failed: ' + (e as Error).message) }
    finally { setImporting(false) }
  }

  async function handleSpreadsheetImport(file: File) {
    setImporting(true)
    setStatusMsg(null)
    try {
      const { imported, skipped } = await backupService.importCustomersFromSpreadsheet(file)
      setStatusMsg(`✅ Imported ${imported} customers (${skipped} skipped).`)
    } catch (e) { setStatusMsg('❌ Spreadsheet import failed: ' + (e as Error).message) }
    finally { setImporting(false) }
  }

  return (
    <div className="p-4 space-y-4 max-w-2xl mx-auto">
      {/* Section tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
        {(['business', 'ai', 'backup'] as const).map(s => (
          <button key={s} onClick={() => setActiveSection(s)} className={`flex-1 py-2 rounded-lg text-xs font-semibold capitalize transition-colors ${activeSection === s ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
            {s === 'business' ? '🏪 Business' : s === 'ai' ? '🤖 AI' : '💾 Backup'}
          </button>
        ))}
      </div>

      {/* Business Info */}
      {activeSection === 'business' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Building2 className="w-5 h-5 text-green-600" />
            <h3 className="font-bold text-gray-800">Business Information</h3>
          </div>
          <SettingField label="Business Name" value={settings.businessName || ''} onChange={v => set('businessName', v)} placeholder="e.g., Sri Lakshmi Milk Dairy" />
          <SettingField label="Owner Name" value={settings.ownerName || ''} onChange={v => set('ownerName', v)} placeholder="Your name" />
          <SettingField label="Phone Number" value={settings.phone || ''} onChange={v => set('phone', v)} placeholder="10-digit mobile" />
          <SettingField label="Address" value={settings.address || ''} onChange={v => set('address', v)} placeholder="Business address" />
        </div>
      )}

      {/* AI Settings */}
      {activeSection === 'ai' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Bot className="w-5 h-5 text-violet-600" />
            <h3 className="font-bold text-gray-800">AI Configuration</h3>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
            <p className="text-xs text-blue-800 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
              Core milk business queries and built-in Telugu/English guides always work 100% offline. Advanced AI answers require either a downloaded local model (Ollama) or an internet-connected AI API.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">AI Mode</label>
            <div className="space-y-2">
              {[
                { value: 'none', label: 'None (Offline Database + Knowledge Base only)', desc: '100% free & offline — zero setup needed' },
                { value: 'ollama', label: 'Ollama (Local LLM - Free & Offline)', desc: 'Runs on your desktop/laptop via Ollama (http://localhost:11434)' },
                { value: 'openai', label: 'OpenAI API (Optional Online)', desc: 'Requires active internet connection & API key' },
                { value: 'gemini', label: 'Google Gemini API (Optional Online)', desc: 'Requires active internet connection & API key' },
                { value: 'custom', label: 'Custom OpenAI-compatible API (Optional Online)', desc: 'Requires active internet connection & endpoint' },
              ].map(opt => (
                <label key={opt.value} className={`flex items-start gap-3 p-3 border rounded-xl cursor-pointer transition-colors ${settings.aiMode === opt.value ? 'border-green-400 bg-green-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <input type="radio" name="aiMode" value={opt.value} checked={settings.aiMode === opt.value} onChange={() => set('aiMode', opt.value)} className="mt-1 accent-green-600" />
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{opt.label}</p>
                    <p className="text-xs text-gray-500">{opt.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {settings.aiMode === 'ollama' && (
            <>
              <SettingField label="Ollama URL" value={settings.ollamaUrl || ''} onChange={v => set('ollamaUrl', v)} placeholder="http://localhost:11434" />
              <SettingField label="Model Name" value={settings.aiModel || ''} onChange={v => set('aiModel', v)} placeholder="e.g., llama3, mistral, gemma2" />
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <p className="text-xs text-amber-800 font-semibold mb-1">Setup Ollama (Free Local AI):</p>
                <p className="text-xs text-amber-700">1. Install Ollama from ollama.com on your computer</p>
                <p className="text-xs text-amber-700">2. Run: <code className="bg-amber-100 px-1 rounded">ollama pull llama3</code></p>
                <p className="text-xs text-amber-700">3. Start Ollama with <code className="bg-amber-100 px-1 rounded">OLLAMA_ORIGINS=* ollama serve</code></p>
              </div>
            </>
          )}

          {(settings.aiMode === 'openai' || settings.aiMode === 'gemini' || settings.aiMode === 'custom') && (
            <>
              {settings.aiMode === 'custom' && <SettingField label="API Endpoint URL" value={settings.ollamaUrl || ''} onChange={v => set('ollamaUrl', v)} placeholder="https://your-api.com/v1/chat/completions" />}
              <SettingField label="API Key" value={settings.apiKey || ''} onChange={v => set('apiKey', v)} type="password" placeholder="Enter your API key" />
              <SettingField label="Model Name" value={settings.aiModel || ''} onChange={v => set('aiModel', v)} placeholder="e.g., gpt-4o-mini, gemini-2.0-flash" />
            </>
          )}
        </div>
      )}

      {/* Backup & Restore */}
      {activeSection === 'backup' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <Database className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-gray-800">Backup, Restore & Transfer</h3>
            </div>

            {statusMsg && (
              <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-800">
                {statusMsg}
              </div>
            )}

            <div className="space-y-3">
              <button onClick={handleExport} disabled={exporting} className="w-full flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl hover:bg-green-100 transition-colors">
                <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Download className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-gray-900 text-sm">Export Full JSON Backup</p>
                  <p className="text-xs text-gray-500">Save all customers, deliveries, payments & settings offline</p>
                </div>
              </button>

              <label className="w-full flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100 transition-colors cursor-pointer">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Upload className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-gray-900 text-sm">{importing ? 'Importing...' : 'Restore JSON Backup'}</p>
                  <p className="text-xs text-gray-500">Restore data from another device or previous backup</p>
                </div>
                <input type="file" accept=".json" className="hidden" disabled={importing} onChange={e => { if (e.target.files?.[0]) handleImport(e.target.files[0]); e.target.value = '' }} />
              </label>

              <label className="w-full flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-colors cursor-pointer">
                <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <FileSpreadsheet className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-gray-900 text-sm">Import Customers (CSV / Excel)</p>
                  <p className="text-xs text-gray-500">Bulk import customer list from .csv or .xlsx</p>
                </div>
                <input type="file" accept=".csv,.xlsx,.xls" className="hidden" disabled={importing} onChange={e => { if (e.target.files?.[0]) handleSpreadsheetImport(e.target.files[0]); e.target.value = '' }} />
              </label>

              <button onClick={() => setShowClearConfirm(true)} className="w-full flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100 transition-colors">
                <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Trash2 className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-gray-900 text-sm">Clear All Local Data</p>
                  <p className="text-xs text-gray-500">Permanently delete all local records (export a backup first)</p>
                </div>
              </button>
            </div>

            <div className="mt-4 bg-gray-50 rounded-xl p-3 space-y-1">
              <p className="text-xs text-gray-700 font-semibold">Manual Device Transfer (Android ↔ Laptop):</p>
              <p className="text-xs text-gray-500">Your Android APK (SQLite) and Laptop PWA (IndexedDB) store data independently offline. To transfer data, export a JSON backup on one device and restore it on the other.</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-bold text-gray-800 mb-2">System Info</h3>
            <div className="space-y-1 text-xs text-gray-500">
              <p>Version: 1.0.0</p>
              <p>Active Database Engine: <strong>{getDatabaseEngine() === 'sqlite' ? 'SQLite (Capacitor Android)' : 'IndexedDB (Web/Desktop PWA)'}</strong></p>
              <p>Mode: 100% Offline-First · Zero Paid APIs</p>
            </div>
          </div>
        </div>
      )}

      {/* Save button */}
      {activeSection !== 'backup' && (
        <button onClick={saveSettings} className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold transition-all shadow-sm ${saved ? 'bg-green-500 text-white' : 'bg-green-600 text-white hover:bg-green-700'}`}>
          {saved ? <><CheckCircle className="w-5 h-5" /> Saved!</> : <><Save className="w-5 h-5" /> Save Settings</>}
        </button>
      )}

      <ConfirmDialog
        isOpen={showClearConfirm}
        title="Clear All Data"
        message="This will permanently delete ALL customers, deliveries, payments and settings. Export a backup first!"
        confirmLabel="Clear Everything"
        onConfirm={async () => {
          await Promise.all(Object.values(STORES).map(s => dbClear(s)))
          setShowClearConfirm(false)
          window.location.reload()
        }}
        onCancel={() => setShowClearConfirm(false)}
        danger
      />
    </div>
  )
}
