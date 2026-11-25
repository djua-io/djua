import { readConfiguredQuotes, effectiveQuote } from './configured-quotes'
import type { QuoteStatus } from '../../domain/quotes'
import { workspaceStorage } from '../access/workspace'
import { readDemoQuotes } from './quote-access'

/** Public source using the same current-quote status convention as the list screen. */
export function readQuotesForOverview() {
  const current = workspaceStorage.get<{ status: QuoteStatus }>('djua-quote', { status: 'Brouillon' })
  return [...readConfiguredQuotes().map(q => effectiveQuote(q)).filter(q => !q.archived), ...readDemoQuotes().map(quote => quote.id === 'OE-2026-00847' ? { ...quote, status: current.status === 'Brouillon' ? 'Partagé' as const : current.status } : { ...quote })]
}
