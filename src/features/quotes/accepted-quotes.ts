import type { QuoteStatus } from '../../domain/quotes'
import { browserStorage } from '../../shared/lib/browser-storage'
import { quoteRecords } from './quote-records'

/** Public source for the downstream commissioning flow. */
export function getAcceptedQuotes() {
  const current = browserStorage.get<{ status: QuoteStatus }>('djua-quote', { status: 'Brouillon' })
  return Object.values(quoteRecords).filter(quote => (quote.id === 'OE-2026-00847' ? current.status : quote.status) === 'Accepté')
}
