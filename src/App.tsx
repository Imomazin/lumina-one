import { Suspense, lazy, type ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
const Layout = lazy(() => import('./core/layout').then(m => ({ default: m.Layout })))
const Overview = lazy(() => import('./pages/Overview'))
const ExternalIntelligence = lazy(() => import('./pages/ExternalIntelligence'))
const CorporateIntelligence = lazy(() => import('./pages/CorporateIntelligence'))
const GlobalRiskIntelligence = lazy(() => import('./pages/GlobalRiskIntelligence'))
const SimulationLab = lazy(() => import('./pages/SimulationLab'))
const RecommendationStudio = lazy(() => import('./pages/RecommendationStudio'))
const ReportingStudio = lazy(() => import('./pages/ReportingStudio'))
const EnterpriseWorkspace = lazy(() => import('./pages/EnterpriseWorkspace'))
const WorkflowStudio = lazy(() => import('./pages/WorkflowStudio'))
const IntelligenceExchange = lazy(() => import('./pages/IntelligenceExchange'))
const ControlPlane = lazy(() => import('./pages/ControlPlane'))
const AssistantWorkspace = lazy(() => import('./pages/AssistantWorkspace'))
import { moduleRegistry } from './modules'
import { LuminaProvider } from './context/LuminaContext'
import { AuthProvider } from './auth/AuthContext'
import { OrganisationProvider,useOrganisation } from './auth/OrganisationContext'
const CloudOperations = lazy(() => import('./pages/CloudOperations'))
import { ProtectedRoute } from './auth/ProtectedRoute'
import { LandingPageNew } from './landing/LandingPageNew'
const LoginPage = lazy(() => import('./auth/LoginPage').then(m => ({ default: m.LoginPage })))
const Demo = lazy(() => import('./pages/Demo'))

// Research edition is code-split so the approved landing bundle is unchanged
const Business = lazy(() => import('./pages/Business'))
const Pillar = lazy(() => import('./pages/Pillar'))
const DecisionExecution = lazy(() => import('./pages/DecisionExecution'))
const FrameworkLibrary = lazy(() => import('./pages/FrameworkLibrary'))
const FrameworkRegistry = lazy(() => import('./pages/FrameworkRegistry'))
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
            <Route path="/demo" element={<Suspense fallback={<ModuleLoadingFallback />}><Demo /></Suspense>} />
            <Route path="/login" element={<Suspense fallback={<ModuleLoadingFallback />}><LoginPage /></Suspense>} />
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
                        <Route path="/assistant" element={<AssistantWorkspace />} />
                        <Route path="/business" element={<Business />} />
                        <Route path="/integrations" element={<Navigate to="/app/overview" replace />} />
                        <Route path="/decision-execution" element={<DecisionExecution />} />
                        <Route path="/control-plane" element={<ControlPlane />} />
                        <Route path="/exchange" element={<IntelligenceExchange />} />
                        <Route path="/external-intelligence" element={<ExternalIntelligence />} />
                        <Route path="/corporate-intelligence" element={<CorporateIntelligence />} />
                        <Route path="/global-risk" element={<GlobalRiskIntelligence />} />
                        <Route path="/strategic-studio/*" element={<Pillar id="strategy" />} />
<Route path="/risk-studio/*" element={<Pillar id="risk" />} />
<Route path="/financial-studio/*" element={<Pillar id="finance" />} />
<Route path="/simulation-lab" element={<SimulationLab />} />
<Route path="/recommendations" element={<RecommendationStudio />} />
<Route path="/reporting-studio" element={<ReportingStudio />} />
<Route path="/enterprise-workspace" element={<EnterpriseWorkspace />} />
<Route path="/workflow" element={<WorkflowStudio />} />
<Route path="/collaboration" element={<CloudOperations />} />
<Route path="/frameworks" element={<Navigate to="/app/frameworks/strategy" replace />} />
<Route path="/frameworks/:pillar" element={<FrameworkLibrary />} />
<Route path="/framework-registry" element={<FrameworkRegistry />} />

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

function ScopedLayout({children}:{children:ReactNode}){const {scope}=useOrganisation();return <Suspense fallback={<ModuleLoadingFallback />}><Layout key={scope}>{children}</Layout></Suspense>}

function ScopedLuminaProvider({children}:{children:ReactNode}){const {scope}=useOrganisation();return <LuminaProvider key={scope}>{children}</LuminaProvider>}
