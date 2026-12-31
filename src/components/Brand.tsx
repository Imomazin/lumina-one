import { Link } from 'react-router-dom'
import { ROUTES } from '../routes'

export function Brand({ compact = false }: { compact?: boolean }) {
  return <Link to={ROUTES.landing} className="lumina-brand" aria-label="Lumina One home">
    <span className="lumina-mark" aria-hidden="true"><i/><i/><i/></span>
    {!compact && <span className="lumina-wordmark">LUMINA<span>ONE</span></span>}
  </Link>
}
