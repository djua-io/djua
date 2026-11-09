import type { ReactNode } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { Card } from '../Card/Card'
import './workflow-summary.css'

type SummaryItem = { label: string; value: ReactNode; detail?: ReactNode; icon: ReactNode; complete: boolean; showStatusIcon?: boolean; avatar?: ReactNode }

/** Saved workflow facts followed by a contextual next action. Business rules stay with the caller. */
export function WorkflowSummary({ title, description, icon, iconTone = 'accent', items, nextTitle, nextDescription, actions, className = '' }: {
  title: string; description: string; icon: ReactNode; items: SummaryItem[]
  nextTitle: string; nextDescription: ReactNode; actions: ReactNode; className?: string; iconTone?: 'accent' | 'success' | 'warning'
}) {
  return <Card className={'workflowSummary ' + className}>
    <header className="workflowSummaryHeading"><i className={'workflowSummaryIcon--' + iconTone}>{icon}</i><div><h2>{title}</h2><p>{description}</p></div></header>
    <div className="workflowSummaryFacts">{items.map(item => <article key={item.label}>{item.avatar ? <span className="workflowSummaryAvatar">{item.avatar}</span> : <i className={item.showStatusIcon === false ? 'is-custom' : item.complete ? 'is-complete' : ''}>{item.complete && item.showStatusIcon !== false ? <Check size={17} /> : item.icon}</i>}<div><small>{item.label}</small><b>{item.value}</b>{item.detail && <p>{item.detail}</p>}</div></article>)}</div>
    <section className="workflowSummaryNext"><i><ArrowRight size={21} /></i><div><h2>{nextTitle}</h2><p>{nextDescription}</p><div className="workflowSummaryActions">{actions}</div></div></section>
  </Card>
}
