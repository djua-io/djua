import { readConfiguredQuotes, effectiveQuote } from './configured-quotes'
import type { QuoteStatus } from '../../domain/quotes'
import { browserStorage } from '../../shared/lib/browser-storage'
import { quoteRecords } from './quote-records'

/** Public source using the same current-quote status convention as the list screen. */
export function readQuotesForOverview() {
  const current = browserStorage.get<{ status: QuoteStatus }>('djua-quote', { status: 'Brouillon' })
  return [...readConfiguredQuotes().map(q => effectiveQuote(q)).filter(q => !q.archived), ...Object.values(quoteRecords).map(quote => quote.id === 'OE-2026-00847' ? { ...quote, status: current.status === 'Brouillon' ? 'Partagé' as const : current.status } : { ...quote })]
}
