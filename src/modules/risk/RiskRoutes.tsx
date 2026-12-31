import { Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ProtectedRoute } from './components/ProtectedRoute';

// Protected pages
import { Dashboard } from './pages/Dashboard';
import { RiskRegister } from './pages/RiskRegister';
import { Alerts } from './pages/Alerts';
import { Analytics } from './pages/Analytics';
import { Reports } from './pages/Reports';
import { AICoach } from './pages/AICoach';
import { RiskFrameworks } from './pages/RiskFrameworks';
import { Team } from './pages/Team';
import { Settings } from './pages/Settings';
import { Admin } from './pages/Admin';
import { DataAnalysis } from './pages/DataAnalysis';
import { APIGateway } from './pages/APIGateway';

const riskHeadings: Record<string, string> = { register: 'Risk register', alerts: 'Alerts', analytics: 'Analytics', reports: 'Reports', 'ai-coach': 'Risk coach', frameworks: 'Risk frameworks', team: 'Team', settings: 'Settings', admin: 'Administration', 'data-analysis': 'Data analysis', 'api-gateway': 'API gateway' };
export function RiskRoutes() {
  const { pathname } = useLocation();
  const section = pathname.split('/')[3] || '';
  return (
    <div className="work-page work-page-wide risk-workspace">
      <div className="page-heading"><div><p className="section-label">Risk intelligence</p><h1>{riskHeadings[section] || 'Risk'}</h1><p>{section === 'ai-coach' ? 'Rule-based guidance from the active scenario and actual local risk register.' : section === 'register' ? 'Manage locally recorded risks for your active scenario, or inspect the sample register.' : section === 'alerts' ? 'Illustrative alert workflow.' : section === 'analytics' ? 'Risk portfolio analysis.' : section === 'reports' ? 'Create and export risk reports.' : section ? 'Specialist risk management workspace.' : 'Inspect strategic exposure, indicators and risk assessment tools.'}</p></div><Link className="outline-button" to="/app/control-plane">Control plane <ArrowUpRight size={18}/></Link></div>
      <Routes>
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
            <AICoach />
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
            <APIGateway />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/app/risk" replace/>}/>
      </Routes>
    </div>
  );
}
