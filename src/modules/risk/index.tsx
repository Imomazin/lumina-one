import { Navigate, useLocation } from 'react-router-dom'
import { legacyRiskTarget } from './redirects'

export function RiskModule() {
  const { pathname } = useLocation()
  return <Navigate replace to={legacyRiskTarget(pathname)} />
}
