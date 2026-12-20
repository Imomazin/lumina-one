import { Routes, Route, Navigate } from 'react-router-dom'
import { StrategyDashboard } from './pages/StrategyDashboard'

export function StrategyRoutes() {
  return (
    <Routes>
      <Route path="/integrations" element={<Navigate replace to="/app/strategic-studio/integrations"/>} />
      {/* All routes are relative to /strategy */}
      <Route path="/" element={<StrategyDashboard />} />
      <Route path="/*" element={<StrategyDashboard />} />
    </Routes>
  )
}
