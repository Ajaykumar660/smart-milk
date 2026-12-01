import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, CalendarCheck, IndianRupee, MoreHorizontal, X, Database, FileSpreadsheet, BarChart3, Bot, Settings } from 'lucide-react'

const ITEMS = [
  { path: '/', label: 'Home', icon: LayoutDashboard, exact: true },
  { path: '/customers', label: 'Customers', icon: Users },
  { path: '/attendance', label: 'Attend', icon: CalendarCheck },
  { path: '/payments', label: 'Payments', icon: IndianRupee },
]

const MORE_ITEMS = [
  { path: '/reports', label: 'Reports · నివేదికలు', icon: BarChart3 },
  { path: '/database', label: 'Database · డేటాబేస్', icon: Database },
  { path: '/export', label: 'Excel / CSV · ఎక్సెల్', icon: FileSpreadsheet },
  { path: '/ai', label: 'AI Assistant · AI సహాయకుడు', icon: Bot },
  { path: '/settings', label: 'Settings · సెట్టింగులు', icon: Settings },
]

export default function BottomNav() {
  const [openMore, setOpenMore] = useState(false)
  const navigate = useNavigate()

  return (
    <>
      {openMore && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpenMore(false)} />
          <div className="relative bg-white rounded-t-2xl p-4 pb-6 shadow-2xl space-y-2 animate-fade-in">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <span className="font-bold text-gray-800 text-sm">More Options · మరిన్ని</span>
              <button onClick={() => setOpenMore(false)} className="p-1.5 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              {MORE_ITEMS.map(({ path, label, icon: Icon }) => (
                <button
                  key={path}
                  onClick={() => { setOpenMore(false); navigate(path) }}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-gray-50 hover:bg-green-50 text-left border border-gray-100 transition-colors"
                >
                  <Icon className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <span className="text-xs font-semibold text-gray-800">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40 shadow-lg">
        <div className="flex items-stretch h-16">
          {ITEMS.map(({ path, label, icon: Icon, exact }) => (
            <NavLink
              key={path}
              to={path}
              end={exact}
              className={({ isActive }) =>
                `relative flex-1 flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                  isActive ? 'text-green-600' : 'text-gray-500'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`w-5 h-5 ${isActive ? 'text-green-600' : 'text-gray-400'}`} />
                  <span className="text-[10px]">{label}</span>
                  {isActive && <div className="absolute bottom-0 w-6 h-0.5 bg-green-600 rounded-full" />}
                </>
              )}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setOpenMore(true)}
            className="flex-1 flex flex-col items-center justify-center gap-1 text-xs font-medium text-gray-500 hover:text-green-600"
          >
            <MoreHorizontal className="w-5 h-5 text-gray-400" />
            <span className="text-[10px]">More</span>
          </button>
        </div>
      </nav>
    </>
  )
}
