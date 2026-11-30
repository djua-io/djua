import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

type Metric = { label: string; value: ReactNode; icon: LucideIcon }

export function ProductDetailLayout<T extends string>({
  title, metadata, actions, visual, metrics, metricsLabel, tabs, tabsLabel, currentTab, onTabChange, children, sidebar, sidebarLabel,
}: {
  title: string; metadata: ReactNode; actions: ReactNode; visual: ReactNode; metrics: Metric[]; metricsLabel: string
  tabs: { value: T; label: string }[]; tabsLabel: string; currentTab: T; onTabChange: (tab: T) => void
  children: ReactNode; sidebar: ReactNode; sidebarLabel: string
}) {
  return <>
    <header className="productDetailHead">
      <div><h1>{title}</h1><div className="productDetailMetadata">{metadata}</div></div>
      <div className="productDetailActions">{actions}</div>
    </header>
    <section className="productHero" aria-label={metricsLabel}>
      <div className="productHeroVisual">{visual}</div>
      <div className="productHeroMetrics">
        {metrics.map(({ label, value, icon: Icon }) => <article key={label}>
          <Icon size={22} aria-hidden="true" /><span><small>{label}</small><b>{value}</b></span>
        </article>)}
      </div>
    </section>
    <nav className="productDetailTabs" aria-label={tabsLabel}>
      {tabs.map(({ value, label }) => <button type="button" key={value} aria-pressed={currentTab === value}
        className={currentTab === value ? 'active' : undefined} onClick={() => onTabChange(value)}>{label}</button>)}
    </nav>
    <div className="productDetailLayout">
      <div className="productDetailMain">{children}</div>
      {sidebar && <aside className="productDetailRail" aria-label={sidebarLabel}>{sidebar}</aside>}
    </div>
  </>
}

export function ProductDetailPanel({ title, icon: Icon, children, summary = false, className = '' }: {
  title: string; icon: LucideIcon; children: ReactNode; summary?: boolean; className?: string
}) {
  return <section className={[summary ? 'productDetailSummary' : 'productDetailCard', className].filter(Boolean).join(' ')}>
    <header><Icon size={22} aria-hidden="true" /><h2>{title}</h2></header>
    {children}
  </section>
}
