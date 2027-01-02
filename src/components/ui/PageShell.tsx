import { ReactNode } from 'react'

interface PageShellProps {
  children: ReactNode
}

/**
 * PageShell - Main container for all dashboard pages
 *
 * Provides:
 * - Full-width workspace with shared gutters
 * - Horizontal centering
 * - Consistent padding
 * - Vertical spacing
 */
export function PageShell({ children }: PageShellProps) {
  return (
    <div className="l1-workspace-page py-8 space-y-8">
      {children}
    </div>
  )
}
