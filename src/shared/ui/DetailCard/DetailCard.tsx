import type { ReactNode } from 'react'
import { Card } from '../Card/Card'
import './detail-card.css'

/** Common card structure for a detail page's main content and contextual rail. */
export function DetailCard({ title, meta, children, className = '' }: { title: string; meta?: ReactNode; children: ReactNode; className?: string }) {
  return <Card className={'detailCard ' + className}><header className="detailCardHeading"><h2>{title}</h2>{meta}</header><div className="detailCardBody">{children}</div></Card>
}
