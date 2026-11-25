import type { ReactNode } from 'react'
import { CalendarClock, Home, Mail, Phone } from 'lucide-react'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { QuoteSalespersonCard, QuoteSummaryCard } from './QuoteContextCards'

/** Keep payment and customer details ahead of the salesperson on every quote detail page. */
export function QuoteDetailSidebarCards({ quote, paymentContent }: { quote: QuoteDirectoryEntry; paymentContent?: ReactNode }) {
  return <>
    <QuoteSummaryCard quote={quote} reference={quote.id} client={quote.client} showQuoteLink={false} showTotal={false} showPayment={false} />
    {paymentContent ?? <QuotePaymentCard quote={quote} />}
    <QuoteClientInformation quote={quote} />
    <QuoteSalespersonCard quote={quote} />
  </>
}

function QuotePaymentCard({ quote }: { quote: QuoteDirectoryEntry }) {
  const isCash = quote.payment === 'Comptant'
  const amount = quote.amount.toLocaleString('fr-FR')
  return <section className="detailRailCard detailPayment"><h2>Paiement</h2><div className="paymentDetailHighlight"><i><CalendarClock size={23} /></i><span><b>{isCash ? 'Paiement comptant' : 'Paiement échelonné'}</b><small>{isCash ? 'Paiement unique' : `${quote.payment} · ${quote.monthly}`}</small></span></div><dl>{isCash ? <div><dt>Montant à régler</dt><dd>{amount} $</dd></div> : <><div><dt>Premier paiement (aujourd’hui)</dt><dd>{quote.monthly.split(' /')[0]}</dd></div><div><dt>Mensualités restantes</dt><dd>{quote.monthly}</dd></div><div><dt>Prochaine échéance</dt><dd>28 sept. 2026</dd></div></>}</dl><hr /><strong>{isCash ? 'Total à régler' : 'Total à payer'} <b>{amount} $</b></strong></section>
}

function QuoteClientInformation({ quote }: { quote: QuoteDirectoryEntry }) {
  return <section className="detailRailCard clientInformation"><h2>Informations client</h2>{quote.phone && <p><Phone size={17} /><span>{quote.phone}</span></p>}{quote.email && <p><Mail size={17} /><span>{quote.email}</span></p>}<p><Home size={17} /><span>{quote.address}<br />{quote.city}</span></p></section>
}
