import { ReactNode } from 'react'
export default function PageContainer({ children, maxWidth = 'default' }: { children: ReactNode; maxWidth?: 'default' | 'wide' | 'full' }) {
  return <div className={`work-page work-page-${maxWidth}`}>{children}</div>
}
