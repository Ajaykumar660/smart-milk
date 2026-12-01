import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import BottomNav from './BottomNav'
import Header from './Header'

export default function Layout() {
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar - visible on md+ screens */}
      <div className="hidden md:flex md:flex-shrink-0">
        <Sidebar />
      </div>
      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto scrollbar-hide">
          <div className="pb-20 md:pb-6">
            <Outlet />
          </div>
        </main>
        {/* Bottom nav - visible on mobile */}
        <div className="md:hidden">
          <BottomNav />
        </div>
      </div>
    </div>
  )
}
