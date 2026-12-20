import { Suspense, lazy, type ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from './core/layout'
import Overview from './pages/Overview'
import ExternalIntelligence from './pages/ExternalIntelligence'
import CorporateIntelligence from './pages/CorporateIntelligence'
import GlobalRiskIntelligence from './pages/GlobalRiskIntelligence'
import StrategicIntelligence from './pages/StrategicIntelligence'
import RiskStudio from './pages/RiskStudio'
import FinancialStudio from './pages/FinancialStudio'
import SimulationLab from './pages/SimulationLab'
import RecommendationStudio from './pages/RecommendationStudio'
import ReportingStudio from './pages/ReportingStudio'
import EnterpriseWorkspace from './pages/EnterpriseWorkspace'
import WorkflowStudio from './pages/WorkflowStudio'
import IntelligenceExchange from './pages/IntelligenceExchange'
import ControlPlane from './pages/ControlPlane'
import { moduleRegistry } from './modules'
import { LuminaProvider } from './context/LuminaContext'
import { AuthProvider } from './auth/AuthContext'
import { OrganisationProvider,useOrganisation } from './auth/OrganisationContext'
import CloudOperations from './pages/CloudOperations'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { LandingPageNew } from './landing/LandingPageNew'
import { LoginPage } from './auth/LoginPage'

// Research edition is code-split so the approved landing bundle is unchanged
const Business = lazy(() => import('./pages/Business'))
const IntegrationCentre = lazy(() => import('./pages/IntegrationCentre'))
const DecisionExecution = lazy(() => import('./pages/DecisionExecution'))
const FrameworkLibrary = lazy(() => import('./pages/FrameworkLibrary'))
const ResearchRoutes = lazy(() => import('./research/ResearchRoutes'))

export default function App() {
  return (
    <AuthProvider>
      <OrganisationProvider>
      <ScopedLuminaProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPageNew />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/research/*"
              element={
                <Suspense fallback={<ModuleLoadingFallback />}>
                  <ResearchRoutes />
                </Suspense>
              }
            />

            {/* Protected app routes */}
            <Route
              path="/app/*"
              element={
                <ProtectedRoute>
                  <ScopedLayout>
                    <Suspense fallback={<ModuleLoadingFallback />}>
                      <Routes>
                        <Route path="/" element={<Navigate to="/app/overview" replace />} />
                        <Route path="/overview" element={<Overview />} />
                        <Route path="/business" element={<Business />} />
                        <Route path="/integrations" element={<IntegrationCentre />} />
                        <Route path="/decision-execution" element={<DecisionExecution />} />
                        <Route path="/control-plane" element={<ControlPlane />} />
                        <Route path="/exchange" element={<IntelligenceExchange />} />
                        <Route path="/external-intelligence" element={<ExternalIntelligence />} />
                        <Route path="/corporate-intelligence" element={<CorporateIntelligence />} />
                        <Route path="/global-risk" element={<GlobalRiskIntelligence />} />
                        <Route path="/strategic-studio" element={<StrategicIntelligence />} />
<Route path="/risk-studio" element={<RiskStudio />} />
<Route path="/financial-studio" element={<FinancialStudio />} />
<Route path="/simulation-lab" element={<SimulationLab />} />
<Route path="/recommendations" element={<RecommendationStudio />} />
<Route path="/reporting-studio" element={<ReportingStudio />} />
<Route path="/enterprise-workspace" element={<EnterpriseWorkspace />} />
<Route path="/workflow" element={<WorkflowStudio />} />
<Route path="/collaboration" element={<CloudOperations />} />
<Route path="/frameworks" element={<Navigate to="/app/frameworks/strategy" replace />} />
<Route path="/frameworks/:pillar" element={<FrameworkLibrary />} />

                        {/* Dynamically generate routes from module registry */}
                        {moduleRegistry.map((module) => {
                          const ModuleComponent = module.component
                          return (
                            <Route
                              key={module.id}
                              path={`${module.baseRoute.replace('/', '')}/*`}
                              element={<ModuleComponent />}
                            />
                          )
                        })}
                      </Routes>
                    </Suspense>
                  </ScopedLayout>
                </ProtectedRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </ScopedLuminaProvider>
      </OrganisationProvider>
    </AuthProvider>
  )
}

function ModuleLoadingFallback() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <div className="w-8 h-8 border-4 border-slate-200 dark:border-slate-700 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading module...</p>
      </div>
    </div>
  )
}

function ScopedLayout({children}:{children:ReactNode}){const {scope}=useOrganisation();return <Layout key={scope}>{children}</Layout>}

function ScopedLuminaProvider({children}:{children:ReactNode}){const {scope}=useOrganisation();return <LuminaProvider key={scope}>{children}</LuminaProvider>}
