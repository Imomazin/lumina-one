import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ThemeToggle } from '../components/ThemeToggle'
import { LuminaOneLogo } from '../components/LuminaOneLogo'

export function ResearchShell({ children, participant = false }: { children: ReactNode; participant?: boolean }) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <LuminaOneLogo size={28} />
            <span className="font-semibold text-gray-900 dark:text-white">Lumina One</span>
            <span className="hidden sm:inline text-sm text-gray-500">{participant ? 'Decision task' : 'Research edition'}</span>
          </div>
          <div className="flex items-center gap-3">
          <ThemeToggle />
          {!participant && (
            <Link to="/research" className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Researcher console
            </Link>
          )}
          </div>
        </div>
      </header>
      <div role="note" className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2">
          Rehearsal mode. Synthetic cases only, no participant data, stored in this browser only. Not approved for use with participants.
        </div>
      </div>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">{children}</main>
    </div>
  )
}
