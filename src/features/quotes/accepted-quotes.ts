import { readConfiguredQuotes } from './configured-quotes'
import { plans } from '../../domain/financing'
import type { QuoteStatus } from '../../domain/quotes'
import { browserStorage } from '../../shared/lib/browser-storage'
import { quoteRecords } from './quote-records'

/** Public source for the downstream commissioning flow. */
export function getAcceptedQuotes() {
  const current = browserStorage.get<{ status: QuoteStatus; payment?: 'cash' | 'plan'; plan?: number }>('djua-quote', { status: 'Brouillon' })
  const plan = plans.find(plan => plan.months === current.plan)
  return [...readConfiguredQuotes().filter(q=>q.status==='Accepté'), ...Object.values(quoteRecords).map(quote => quote.id === 'OE-2026-00847' ? { ...quote, status: current.status, amount: current.payment === 'cash' ? 2850 : plan?.total ?? quote.amount, payment: current.payment === 'cash' ? 'Comptant' : plan ? plan.months + ' mois' : quote.payment, monthly: current.payment === 'cash' ? 'Paiement unique' : plan ? plan.monthly + ' $ / mois' : quote.monthly } : quote).filter(quote => (quote.id === 'OE-2026-00847' ? current.status : quote.status) === 'Accepté')]
}
