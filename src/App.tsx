import { HashRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import Dashboard from './pages/Dashboard'
import CustomerList from './pages/CustomerList'
import CustomerProfile from './pages/CustomerProfile'
import DailyAttendance from './pages/DailyAttendance'
import Payments from './pages/Payments'
import DatabaseView from './pages/DatabaseView'
import ExcelExport from './pages/ExcelExport'
import Reports from './pages/Reports'
import AIAssistant from './pages/AIAssistant'
import CloudSync from './pages/CloudSync'
import Settings from './pages/Settings'

export default function App() {
  return (
    <HashRouter basename="/smart-milk/">
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="customers" element={<CustomerList />} />
          <Route path="customers/:id" element={<CustomerProfile />} />
          <Route path="attendance" element={<DailyAttendance />} />
          <Route path="payments" element={<Payments />} />
          <Route path="database" element={<DatabaseView />} />
          <Route path="export" element={<ExcelExport />} />
          <Route path="reports" element={<Reports />} />
          <Route path="ai" element={<AIAssistant />} />
          <Route path="cloud" element={<CloudSync />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
