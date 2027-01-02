import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { LandingPageNew } from './landing/LandingPageNew'
import { PageTitle } from './components/PageTitle'
import { AuthReturnRedirect } from './auth/AuthReturnRedirect'

// Public pages load without authentication, Supabase or workspace state.
const Demo = lazy(() => import('./pages/Demo'))
const ResearchRoutes = lazy(() => import('./research/ResearchRoutes'))
const AppShell = lazy(() => import('./AppShell'))

export default function App() {
  return (
    <BrowserRouter>
      <PageTitle />
      <AuthReturnRedirect />
      <Routes>
        <Route path="/" element={<LandingPageNew />} />
        <Route path="/demo" element={<Suspense fallback={<Loading />}><Demo /></Suspense>} />
        <Route path="/research/*" element={<Suspense fallback={<Loading />}><ResearchRoutes /></Suspense>} />
        <Route path="*" element={<Suspense fallback={<Loading />}><AppShell /></Suspense>} />
      </Routes>
    </BrowserRouter>
  )
}

function Loading() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-[#08070d]" role="status">
      <div className="text-center">
        <div className="w-8 h-8 border-4 border-slate-700 border-t-violet-300 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-slate-400">Loading</p>
      </div>
    </div>
  )
}
