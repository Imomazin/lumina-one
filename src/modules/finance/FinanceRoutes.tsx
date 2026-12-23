import { Routes, Route, Navigate } from 'react-router-dom'
import { FinanceDashboard } from './pages/FinanceDashboard'

export function FinanceRoutes() {
  return (
    <Routes>
      <Route path="/integrations" element={<Navigate replace to="/app/financial-studio/integrations"/>} />
      {/* All routes are relative to /finance */}
      <Route path="/" element={<FinanceDashboard />} />
      <Route path="/*" element={<FinanceDashboard />} />
    </Routes>
  )
}
