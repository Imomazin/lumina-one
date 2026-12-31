import { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
}

/**
 * Card - Content container with elevation and borders
 *
 * Provides:
 * - Rounded corners (rounded-xl)
 * - White background with dark mode support
 * - Border and subtle shadow
 * - Internal padding
 */
export function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`lumina-panel rounded-md border border-gray-200 dark:border-gray-800 p-5 ${className}`}>
      {children}
    </div>
  )
}
