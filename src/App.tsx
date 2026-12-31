import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from './core/layout'
import Overview from './pages/Overview'
import ControlPlane from './pages/ControlPlane'
import ScenarioLab from './pages/ScenarioLab'
import AgentStudio from './pages/AgentStudio'
import IntegrationStudio from './pages/IntegrationStudio'
import {OperationsRuntime} from './components/OperationsRuntime'
import { AgentRuntime } from './components/AgentRuntime'
import { moduleRegistry } from './modules'
import { LuminaProvider } from './context/LuminaContext'
import { AuthProvider } from './auth/AuthContext'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { LandingPage } from './landing/LandingPage'
import { ThemeProvider } from './modules/risk/contexts/ThemeContext'
import { LoginPage } from './auth/LoginPage'

const Operations=lazy(()=>import('./pages/Operations'))
const SimulationLab=lazy(()=>import('./pages/SimulationLab'))

export default function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <LuminaProvider>
        <AgentRuntime/><OperationsRuntime/>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Protected app routes */}
            <Route
              path="/app/*"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Suspense fallback={<ModuleLoadingFallback />}>
                      <Routes>
                        <Route path="/" element={<Navigate to="/app/overview" replace />} />
                        <Route path="/overview" element={<Overview />} />
                        <Route path="/control-plane" element={<ControlPlane />} />
                        <Route path="/scenario-lab" element={<ScenarioLab />} />
                        <Route path="/agents" element={<AgentStudio />} />
                        <Route path="/integrations" element={<IntegrationStudio />} />
                        <Route path="/operations" element={<Operations />} />
                        <Route path="/simulation" element={<SimulationLab />} />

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
                        <Route path="*" element={<Navigate to="/app/overview" replace/>}/>
                      </Routes>
                    </Suspense>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace/>}/>
          </Routes>
        </BrowserRouter>
      </LuminaProvider>
    </AuthProvider>
    </ThemeProvider>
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
