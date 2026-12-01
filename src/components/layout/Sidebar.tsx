import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Users, CalendarCheck, IndianRupee,
  Database, FileSpreadsheet, BarChart3, Bot, Settings, Milk
} from 'lucide-react'

const NAV = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { path: '/customers', label: 'Customers', icon: Users },
  { path: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { path: '/payments', label: 'Payments', icon: IndianRupee },
  { path: '/database', label: 'Database', icon: Database },
  { path: '/export', label: 'Excel Export', icon: FileSpreadsheet },
  { path: '/reports', label: 'Reports', icon: BarChart3 },
  { path: '/ai', label: 'AI Assistant', icon: Bot },
  { path: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar() {
  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col h-full shadow-sm">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100">
        <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center shadow">
          <Milk className="w-6 h-6 text-white" />
        </div>
        <div>
          <div className="font-bold text-gray-900 text-sm leading-tight">Smart Milk</div>
          <div className="text-xs text-green-600 font-medium">Business Manager</div>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto scrollbar-hide py-3 px-3">
        {NAV.map(({ path, label, icon: Icon, exact }) => (
          <NavLink
            key={path}
            to={path}
            end={exact}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-green-600' : 'text-gray-400'}`} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">Smart Milk Business v1.0</p>
      </div>
    </div>
  )
}
