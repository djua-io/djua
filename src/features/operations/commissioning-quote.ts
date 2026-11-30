import type { CommissioningRecord } from '../../domain/commissioning'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { quoteRecords, jeanQuoteItems } from '../quotes/data'

/** Backfill older demo dossiers while keeping their client, references and recorded progress. */
export function withCommissioningQuote(record: CommissioningRecord): CommissioningRecord {
  if (record.kitSubscription || record.acceptedQuote?.items?.length) return record
  const source = record.acceptedQuote || quoteRecords[record.quoteId]
  const quote: QuoteDirectoryEntry = source ? { ...source, status: 'Accepté', items: (source.items?.length ? source.items : jeanQuoteItems).map(item => ({ ...item })) } : {
    id: record.quoteId, client: record.client, address: record.address, phone: record.phone, email: '', city: record.zone,
    type: 'Installation solaire', date: record.history[0]?.at ? new Intl.DateTimeFormat('fr-FR').format(new Date(record.history[0].at)) : 'Non renseignée',
    salesRepresentative: 'Chris M.', status: 'Accepté', source: 'demo', amount: 2850, payment: 'Comptant', monthly: 'Paiement unique', system: record.kit,
    action: 'Créer le dossier', actionCopy: '', tone: '', items: jeanQuoteItems.map(item => ({ ...item })),
  }
  return { ...record, acceptedQuote: quote }
}
