import { BarChart3, Bell, CheckCircle2, FileText } from 'lucide-react'
import { quoteAmountInUsd, type QuoteDirectoryEntry } from '../../domain/quotes'
import { KpiCard, KpiGrid } from '../../shared/ui'

const usd = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD' })
type QuoteKpiRecord = Pick<QuoteDirectoryEntry, 'amount' | 'policy'> & { status: string }

export function QuoteKpis({ quotes }: { quotes: readonly QuoteKpiRecord[] }) {
  const pending = quotes.filter(quote => ['Brouillon', 'Finalisé', 'Partagé'].includes(quote.status))
  const followups = pending.filter(quote => quote.status === 'Partagé').length
  const accepted = quotes.filter(quote => quote.status === 'Accepté').length
  const pendingValue = pending.reduce((total, quote) => total + quoteAmountInUsd(quote), 0)

  return <KpiGrid label="Indicateurs des devis">
    <KpiCard icon={FileText} tone="orange" label="Devis en cours" value={pending.length} description="Propositions actives" />
    <KpiCard icon={Bell} tone="orange" label="À relancer" value={followups} description="Devis partagés" />
    <KpiCard icon={CheckCircle2} tone="green" label="Acceptés" value={accepted} description="Devis acceptés" />
    <KpiCard icon={BarChart3} tone="blue" label="Valeur en attente" value={usd.format(pendingValue)} description="Propositions actives · USD" />
  </KpiGrid>
}
