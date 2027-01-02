import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { readAuthReturn, SIGN_IN_RETURN } from './authReturn'

const appPaths = /^\/(app|login|join)(\/|$)/

/**
 * Public pages do not load the Supabase client. If a sign-in link lands on one (Supabase falls back to the site URL
 * when a redirect is not allowlisted), pass the tokens to the app, and show link errors on the sign-in page.
 */
export function AuthReturnRedirect() {
  const { pathname, hash, search } = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    const result = readAuthReturn(hash, search)
    if (result.kind === 'session' && !appPaths.test(pathname)) window.location.replace(SIGN_IN_RETURN + hash)
    if (result.kind === 'error') void navigate('/login', { replace: true, state: { linkError: result.message } })
  }, [pathname, hash, search, navigate])
  return null
}
