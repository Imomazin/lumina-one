import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';

// Protected pages
import { Dashboard } from './pages/Dashboard';
import { RiskRegister } from './pages/RiskRegister';
import { Alerts } from './pages/Alerts';
import { Analytics } from './pages/Analytics';
import { Reports } from './pages/Reports';
import { RiskFrameworks } from './pages/RiskFrameworks';
import { Team } from './pages/Team';
import { Settings } from './pages/Settings';
import { Admin } from './pages/Admin';
import { DataAnalysis } from './pages/DataAnalysis';

export function RiskRoutes() {
  return (
    <Routes>
      <Route path="/integrations" element={<Navigate replace to="/app/risk-studio/integrations"/>} />
      {/* All routes are relative to /risk */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/register"
        element={
          <ProtectedRoute>
            <RiskRegister />
          </ProtectedRoute>
        }
      />
      <Route
        path="/alerts"
        element={
          <ProtectedRoute>
            <Alerts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/analytics"
        element={
          <ProtectedRoute>
            <Analytics />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <Reports />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai-coach"
        element={
          <ProtectedRoute>
            <Navigate to="/app/collaboration?tab=advisor" replace />
          </ProtectedRoute>
        }
      />
      <Route
        path="/frameworks"
        element={
          <ProtectedRoute>
            <RiskFrameworks />
          </ProtectedRoute>
        }
      />
      <Route
        path="/team"
        element={
          <ProtectedRoute>
            <Team />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <Admin />
          </ProtectedRoute>
        }
      />
      <Route
        path="/data-analysis"
        element={
          <ProtectedRoute>
            <DataAnalysis />
          </ProtectedRoute>
        }
      />
      <Route
        path="/api-gateway"
        element={
          <ProtectedRoute>
            <Navigate to="/app/risk-studio/integrations" replace />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
