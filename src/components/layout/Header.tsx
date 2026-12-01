import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { WifiOff, Wifi } from 'lucide-react'

const TITLES: Record<string, { en: string; te: string }> = {
  '/': { en: 'Dashboard', te: 'డ్యాష్‌బోర్డ్' },
  '/customers': { en: 'Customers', te: 'కస్టమర్లు' },
  '/attendance': { en: 'Daily Attendance', te: 'రోజువారీ హాజరు' },
  '/payments': { en: 'Payments', te: 'చెల్లింపులు' },
  '/database': { en: 'Database', te: 'డేటాబేస్' },
  '/export': { en: 'Excel Export', te: 'ఎక్స్‌పోర్ట్' },
  '/reports': { en: 'Reports', te: 'నివేదికలు' },
  '/ai': { en: 'AI Assistant', te: 'AI సహాయకుడు' },
  '/settings': { en: 'Settings', te: 'సెట్టింగులు' },
}

export default function Header() {
  const { pathname } = useLocation()
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true)

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  const base = '/' + pathname.split('/')[1]
  const title = TITLES[base] || TITLES['/']

  return (
    <header className="bg-white border-b border-gray-200 px-4 py-3 md:px-6 flex-shrink-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">{title.en}</h1>
          <p className="text-xs text-green-600 font-medium">{title.te}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${online ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>
            {online ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {online ? 'Online' : 'Offline Mode'}
          </span>
          <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
            <span className="text-white text-sm font-bold">🥛</span>
          </div>
        </div>
      </div>
    </header>
  )
}
