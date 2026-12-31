import { ReactNode } from 'react'
export function PageShell({ children }: { children: ReactNode }) {
  return <div className="work-page work-page-default space-y-8">{children}</div>
}
