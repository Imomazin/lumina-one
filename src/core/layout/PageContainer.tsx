import { ReactNode } from 'react'

interface PageContainerProps {
  children: ReactNode
  maxWidth?: 'default' | 'wide' | 'full'
}

/**
 * PageContainer
 *
 * Standard page container for all module pages.
 * Provides a fluid width and consistent gutters.
 */
export default function PageContainer({ children }: PageContainerProps) {
  return (
    <div className="l1-workspace-page py-8">
      {children}
    </div>
  )
}
