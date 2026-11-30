import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft, type LucideIcon } from 'lucide-react'
import { Button } from '../Button/Button'
import './creation-page.css'

export function CreationPage({ title, description, backLabel, onBack, children, summary }: {
  title: string; description?: string; backLabel: string; onBack: () => void; children: ReactNode; summary?: ReactNode
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const main = heading.current?.closest('main')
    if (main) main.scrollTop = 0
    heading.current?.focus({ preventScroll: true })
  }, [title])

  return <section className="workspacePage productCreatePage creationPage">
    <header className="productCreateHead"><div>
      <button type="button" className="productBack" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" />{backLabel}</button>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>{description && <p>{description}</p>}
    </div></header>
    <div className="productCreateLayout">
      <div className="productCreateForm">{children}</div>
      {summary && <aside className="productCreateRail" aria-label="Résumé de la saisie">{summary}</aside>}
    </div>
  </section>
}

export function CreationSection({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  return <section className="productFormCard creationSection">
    <header><i><Icon size={16} aria-hidden="true" /></i><h2>{title}</h2></header>
    {children}
  </section>
}

export function CreationSummary({ title, icon: Icon, items }: {
  title: string; icon: LucideIcon; items: { label: string; value: ReactNode }[]
}) {
  return <section className="productPreview">
    <header><Icon size={20} aria-hidden="true" /><h2>{title}</h2></header>
    <dl>{items.map(({ label, value }) => <div className="creationSummaryFact" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </section>
}

export function CreationActions({ onCancel, children, disabled }: { onCancel: () => void; children: ReactNode; disabled?: boolean }) {
  return <footer className="productCreateActions productCreateFooter">
    <Button secondary onClick={onCancel} disabled={disabled}>Annuler</Button>{children}
  </footer>
}
