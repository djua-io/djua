import { readConfiguredQuotes, effectiveQuote } from './configured-quotes'
import { readDemoQuoteDetails } from './demo-quotes'

/** Public source using the same current-quote status convention as the list screen. */
export function readQuotesForOverview() {
  return [...readConfiguredQuotes().map(q => effectiveQuote(q)).filter(q => !q.archived), ...readDemoQuoteDetails()]
}
