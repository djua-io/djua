import type { ReactNode } from 'react'
import './detail-layout.css'

/** Main workspace with a contextual rail, stacked in reading order on small screens. */
export function DetailLayout({ children, sidebar, sidebarLabel = 'Informations et actions' }: { children: ReactNode; sidebar: ReactNode; sidebarLabel?: string }) {
  return <div className="detailLayoutFrame"><div className="detailLayout"><div className="detailLayoutMain">{children}</div><aside className="detailLayoutSidebar" aria-label={sidebarLabel}>{sidebar}</aside></div></div>
}
