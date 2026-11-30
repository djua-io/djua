import { readConfiguredQuotes } from './configured-quotes'
import { readDemoQuoteDetails } from './demo-quotes'

/** Public source for the downstream commissioning flow. */
export function getAcceptedQuotes() {
  return [...readConfiguredQuotes(), ...readDemoQuoteDetails()].filter(quote => quote.status === 'Accepté')
}
