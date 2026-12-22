import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cloud, Mail, Lock, LogIn, UserPlus, ArrowLeft, CloudUpload, CloudDownload, RefreshCw, LogOut, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { signIn, signUp, signOut, getCurrentUser, type CloudUser } from '../services/cloud/authService'
import { saveCloudConfig, isCloudConfigured } from '../services/cloud/supabaseClient'
import { syncAll, pushAll, pullAll, type SyncResult } from '../services/cloud/syncService'

type Mode = 'login' | 'signup'

export default function CloudSync() {
  const navigate = useNavigate()
  const [user, setUser] = useState<CloudUser | null>(null)
  const [checked, setChecked] = useState(false)
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [supaUrl, setSupaUrl] = useState('')
  const [supaKey, setSupaKey] = useState('')
  const [configured, setConfigured] = useState<boolean | null>(null)
  const [busy, setBusy] = useState<'auth' | 'sync' | 'push' | 'pull' | null>(null)
  const [result, setResult] = useState<SyncResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  if (!checked && typeof window !== 'undefined') {
    setChecked(true)
    isCloudConfigured().then(c => {
      setConfigured(c)
      if (c) getCurrentUser().then(setUser).catch(() => setUser(null))
    })
  }

  async function handleSaveConfig() {
    setError(null)
    if (!supaUrl.trim() || !supaKey.trim()) {
      setError('Enter both the Supabase Project URL and anon key (from Settings steps below).')
      return
    }
    await saveCloudConfig(supaUrl, supaKey)
    setConfigured(true)
    setInfo('Cloud connected. Now sign in or create your owner account.')
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault()
    setBusy('auth')
    setError(null)
    setInfo(null)
    try {
      const u = mode === 'login' ? await signIn(email, password) : await signUp(email, password)
      setUser(u)
      setInfo(mode === 'signup' ? 'Account created! You can now sync your data.' : `Welcome back, ${u.email}`)
      setPassword('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  async function runSync(kind: 'sync' | 'push' | 'pull') {
    setBusy(kind)
    setError(null)
    setResult(null)
    try {
      const r = kind === 'sync' ? await syncAll() : kind === 'push' ? await pushAll() : await pullAll()
      setResult(r)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  async function handleSignOut() {
    await signOut()
    setUser(null)
    setResult(null)
    setInfo('Signed out. Local data stays on this device.')
  }

  return (
    <div className="p-4 space-y-4 max-w-2xl mx-auto">
      <div className="flex items-center gap-2">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-gray-100"><ArrowLeft className="w-5 h-5 text-gray-600" /></button>
        <div className="flex items-center gap-2">
          <Cloud className="w-6 h-6 text-sky-600" />
          <h2 className="text-lg font-bold text-gray-900">Cloud Access — Login from Any Device</h2>
        </div>
      </div>

      {configured === false && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
          <h3 className="font-bold text-gray-800">Step 1 — Connect your Supabase project (one time)</h3>
          <ol className="text-xs text-gray-500 space-y-1 list-decimal list-inside">
            <li>Go to supabase.com → create a free project.</li>
            <li>Open Project Settings → API.</li>
            <li>Copy the "Project URL" and the "anon public" key here.</li>
            <li>Run the SQL from <code className="bg-gray-100 px-1 rounded">supabase-setup.sql</code> (in this app folder) in Supabase SQL Editor to create tables + security rules.</li>
          </ol>
          <input value={supaUrl} onChange={e => setSupaUrl(e.target.value)} placeholder="https://xxxxx.supabase.co" className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
          <input value={supaKey} onChange={e => setSupaKey(e.target.value)} type="password" placeholder="anon public key (eyJhbGci...)" className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
          <button onClick={handleSaveConfig} className="w-full py-3 rounded-2xl bg-sky-600 text-white text-sm font-bold hover:bg-sky-700">Connect Cloud</button>
        </div>
      )}

      {configured && !user && (
        <form onSubmit={handleAuth} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
          <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
            {(['login', 'signup'] as Mode[]).map(m => (
              <button key={m} type="button" onClick={() => setMode(m)} className={`flex-1 py-2 rounded-lg text-xs font-semibold ${mode === m ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
                {m === 'login' ? 'Sign In (Owner)' : 'Create Account'}
              </button>
            ))}
          </div>
          <div className="relative">
            <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={email} onChange={e => setEmail(e.target.value)} type="email" required placeholder="owner@email.com" className="w-full border border-gray-200 rounded-xl pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={password} onChange={e => setPassword(e.target.value)} type="password" required minLength={6} placeholder="Password (min 6 characters)" className="w-full border border-gray-200 rounded-xl pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
          </div>
          <button type="submit" disabled={busy === 'auth'} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-sky-600 text-white text-sm font-bold hover:bg-sky-700 disabled:opacity-60">
            {busy === 'auth' ? <Loader2 className="w-4 h-4 animate-spin" /> : mode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {mode === 'login' ? 'Sign In' : 'Create Owner Account'}
          </button>
          <p className="text-xs text-gray-500 text-center">Same login on phone, laptop or any browser shows the same data after Sync.</p>
        </form>
      )}

      {configured && user && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <div>
                <p className="font-semibold text-gray-900 text-sm">Signed in as {user.email}</p>
                <p className="text-xs text-gray-500">Owner account active</p>
              </div>
            </div>
            <button onClick={handleSignOut} className="flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700">
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button onClick={() => runSync('sync')} disabled={busy !== null} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-sky-600 text-white text-sm font-bold hover:bg-sky-700 disabled:opacity-60">
              {busy === 'sync' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Sync Now
            </button>
            <button onClick={() => runSync('push')} disabled={busy !== null} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-green-600 text-white text-sm font-bold hover:bg-green-700 disabled:opacity-60">
              {busy === 'push' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudUpload className="w-4 h-4" />} Upload
            </button>
            <button onClick={() => runSync('pull')} disabled={busy !== null} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-60">
              {busy === 'pull' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudDownload className="w-4 h-4" />} Download
            </button>
          </div>

          <p className="text-xs text-gray-500">Upload = send this device's data to the cloud · Download = bring cloud data to this device · Sync Now = both, newest wins.</p>

          {result && (
            <div className={`p-3 rounded-xl text-xs font-medium ${result.errors.length ? 'bg-amber-50 border border-amber-200 text-amber-800' : 'bg-green-50 border border-green-200 text-green-800'}`}>
              {result.errors.length ? (
                <>
                  <p className="flex items-center gap-1.5 font-semibold"><AlertCircle className="w-3.5 h-3.5" /> Partial sync</p>
                  <p>Pushed {result.pushed}, pulled {result.pulled}. Issues: {result.errors.join('; ')}</p>
                </>
              ) : (
                <p className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5" /> Done — pushed {result.pushed} records, pulled {result.pulled} records.</p>
              )}
            </div>
          )}
        </div>
      )}

      {info && <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-xs text-sky-800 font-medium">{info}</div>}
      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 font-medium">{error}</div>}

      <div className="bg-gray-50 rounded-2xl p-4 text-xs text-gray-500 space-y-1">
        <p className="font-semibold text-gray-700">How it works</p>
        <p>• The app stays 100% offline-first — everything keeps working without internet.</p>
        <p>• When online and signed in, Sync pushes/pulls customers, deliveries, payments and monthly summaries.</p>
        <p>• On another device: install the app, connect the same Supabase project, sign in with the same email, press Download.</p>
      </div>
    </div>
  )
}
