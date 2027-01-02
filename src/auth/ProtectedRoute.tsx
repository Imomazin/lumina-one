import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth, cloudConfigured } from './AuthContext'
import { useOrganisation } from './OrganisationContext'
import { signInRequired } from './signInPolicy'
import { needsWelcome } from './teams'

export const WELCOME = '/app/welcome'

/**
 * Guards /app. Guests may enter unless the deployment requires sign-in; their records stay in their own browser.
 * Signed-in accounts with no organisation see the welcome flow once.
 */
export function ProtectedRoute({ children, welcome = false }: { children: ReactNode; welcome?: boolean }) {
  const { user, loading } = useAuth()
  const { organisations, ready } = useOrganisation()
  const { pathname, search } = useLocation()

  if (loading) return <div className="min-h-screen grid place-items-center bg-[#08070d] text-slate-300" role="status">Checking your session</div>

  if (signInRequired && !cloudConfigured) return <div className="min-h-screen grid place-items-center bg-[#08070d] text-slate-100 p-6">
    <div className="max-w-md" role="alert"><h1 className="text-2xl mb-3">Sign-in is not available</h1><p className="text-slate-300">This deployment requires an account, but its sign-in service is not configured. Contact the administrator of this site.</p></div>
  </div>

  if (signInRequired && !user) return <Navigate to={'/login?next=' + encodeURIComponent(pathname + search)} replace />

  if (!welcome && needsWelcome(user, ready, organisations.length)) return <Navigate to={WELCOME} replace />

  return <>{children}</>
}
