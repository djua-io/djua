import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, FileText, House, Sun, UserRound, Wallet } from 'lucide-react'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { DetailCard, PersonAvatar } from '../../shared/ui'
import chrisPortrait from '../../assets/chris-demo-portrait.png'
import './quote-context-cards.css'

/** Commercial context shared by quote and downstream installation workflows. */
export function QuoteContextCards({ quote, reference, client, kit, showQuoteLink = true, showTotal = true }: { quote?: QuoteDirectoryEntry; reference: string; client: string; kit?: string; showQuoteLink?: boolean; showTotal?: boolean }) {
  return <><QuoteSummaryCard quote={quote} reference={reference} client={client} kit={kit} showQuoteLink={showQuoteLink} showTotal={showTotal} /><QuoteSalespersonCard quote={quote} /></>
}

export function QuoteSummaryCard({ quote, reference, client, kit, showQuoteLink = true, showTotal = true, showPayment = true }: { quote?: QuoteDirectoryEntry; reference: string; client: string; kit?: string; showQuoteLink?: boolean; showTotal?: boolean; showPayment?: boolean }) {
  return <DetailCard title="Résumé du devis">
      <dl className="detailFacts">
        <dt><FileText size={16} />Référence</dt><dd>{quote && showQuoteLink ? <Link to={'/devis/' + encodeURIComponent(quote.id)}>{quote.id}</Link> : reference}</dd>
        <dt><UserRound size={16} />Client</dt><dd>{quote?.client || client}</dd>
        {quote && <><dt><House size={16} />Type de site</dt><dd>{quote.type}</dd><dt><CalendarDays size={16} />Date du devis</dt><dd>{quote.date}</dd></>}
        {kit && <><dt><Sun size={16} />Kit retenu</dt><dd>{kit}</dd></>}
        {quote && showPayment && <><dt><Wallet size={16} />Paiement</dt><dd>{quote.payment}{quote.payment !== 'Comptant' && <small>{quote.monthly}</small>}</dd></>}
      </dl>
      {showTotal && <div className="detailCardTotal"><span>Montant total</span>{quote ? <strong>{new Intl.NumberFormat('fr-FR',{style:'currency',currency:quote.policy?.documents.currency||'USD'}).format(quote.amount)}</strong> : <span>Non renseigné</span>}</div>}
      {quote && showQuoteLink && <Link className="button secondary" to={'/devis/' + encodeURIComponent(quote.id)}>Consulter le devis<ArrowRight size={16} /></Link>}
      {!quote && <p className="detailCardNote">Le devis d’origine n’est pas chargé dans cette démonstration.</p>}
    </DetailCard>
}

export function QuoteSalespersonCard({ quote }: { quote?: QuoteDirectoryEntry }) {
  const salesRepresentative = quote?.salesRepresentative
  return <DetailCard title={quote?.createdByTechnician ? 'Créateur du devis' : 'Commercial du devis'}>
      <div className="detailPerson"><PersonAvatar name={salesRepresentative || ''} src={salesRepresentative === 'Chris M.' ? chrisPortrait : undefined} /><div><b>{salesRepresentative || 'Non renseigné'}</b>{salesRepresentative && <small>{quote?.createdByTechnician ? 'Technicien' : 'Commercial · Créateur du devis'}</small>}</div></div>
      {!salesRepresentative && <p className="detailCardNote">Le commercial n’est pas renseigné dans le devis d’origine.</p>}
    </DetailCard>
}
