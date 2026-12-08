import { CalendarDays, FileText, MapPin, UserRound } from 'lucide-react'
import { preliminarySizingText, type QuoteDirectoryEntry, type QuoteLineItem } from '../../domain/quotes'
import { renderMessage } from '../../domain/settings'
import { DataTable, DetailCard, TableEmptyState } from '../../shared/ui'
import solarPanelsProduct from '../../assets/solar-panels-product.png'
import batteryProduct from '../../assets/battery-product.png'
import inverterProduct from '../../assets/inverter-product.png'
import installationServiceKit from '../../assets/installation-service-kit.png'
import solarCableKit from '../../assets/solar-cable-kit.png'
import solarMountingKit from '../../assets/solar-mounting-kit.png'
import { quoteDocumentItems, quoteFieldVisible } from './quote-document-data'
import './quote-details.css'

const images: Record<QuoteLineItem['kind'], string> = { panels: solarPanelsProduct, battery: batteryProduct, inverter: inverterProduct, installation: installationServiceKit, cables: solarCableKit, mounting: solarMountingKit }
const money = (amount: number) => amount.toLocaleString('fr-FR') + ' $'

/** Read-only commercial document, shared with downstream commissioning details. */
export function QuoteDetails({ quote, reference, client }: { quote?: QuoteDirectoryEntry; reference: string; client: string }) {
  if (!quote) return <DetailCard title={'Devis ' + reference} className="quoteDocumentCard"><TableEmptyState icon={FileText} title="Devis d’origine indisponible" description={`Le devis ${reference} de ${client} n’est pas chargé dans cette démonstration. Son contenu apparaîtra ici dès qu’il sera disponible.`} /></DetailCard>
  const policy = quote.policy
  const visible = (field: string) => quoteFieldVisible(quote, field)
  const money = (amount: number) => policy ? new Intl.NumberFormat('fr-FR', { style: 'currency', currency: policy.documents.currency }).format(amount) : amount.toLocaleString('fr-FR') + ' $'
  const items = quoteDocumentItems(quote)
  const systemTotal = items.reduce((total, item) => total + item.quantity * item.unitPrice, 0)
  return <DetailCard title={'Devis ' + quote.id} meta={quote.source === 'demo' && <span>Démonstration</span>} className="quoteDocumentCard">
    {policy && <div className="configuredDocumentIdentity" style={{ borderColor: policy.documents.color }}>
      {policy.documents.logo && <img src={policy.documents.logo} alt="Orange Énergie" />}<div><h2 style={{ color: policy.documents.color }}>Orange Énergie</h2><small>{policy.organization.legalName}</small>{policy.documents.showContacts && <p>{policy.organization.address}<br />{policy.organization.email} · {policy.organization.phone}</p>}{policy.organization.registration && <small>Enregistrement : {policy.organization.registration}</small>}{policy.organization.taxId && <small>Identifiant fiscal : {policy.organization.taxId}</small>}</div>
    </div>}
    <div className="quoteDocumentMeta">{visible('client') && <span><UserRound size={18} /><span><b>{quote.client}</b><small>{quote.type}</small></span></span>}{visible('dates') && <span><CalendarDays size={18} /><span><small>Date du devis</small><b>{quote.date}</b></span></span>}</div>
    {visible('address') && quote.address && <div className="quoteDocumentMeta"><span><MapPin size={18} /><span><small>Adresse d’installation</small><b>{quote.address}</b></span></span></div>}
    {visible('system') && quote.system && <p className="configuredDocumentNote">Système recommandé : {quote.system}</p>}
    {quote.preliminarySizing && <p className="configuredDocumentNote">{preliminarySizingText}</p>}
    {(visible('equipment') || visible('services')) && <div className="quoteDocumentTableScroll"><DataTable className="quoteDocumentTable" aria-label={'Détail du devis ' + quote.id}>
      <thead><tr><th>Élément</th><th>Détails</th><th>Qté</th><th>Prix unitaire</th><th>Total</th></tr></thead>
      <tbody>{items.length ? items.map(item => <tr key={item.kind}><td><div className="quoteDocumentItem"><img src={images[item.kind]} alt="" /><span><b>{item.name}</b>{item.details && <small>{item.details}</small>}</span></div></td><td>{item.description}</td><td>{item.quantity}</td><td>{money(item.unitPrice)}</td><td><b>{money(item.quantity * item.unitPrice)}</b></td></tr>) : <tr><td><b>Système solaire et prestations</b></td><td>Détail des équipements non renseigné dans le devis chargé.</td><td>—</td><td>—</td><td><b>{money(quote.amount)}</b></td></tr>}</tbody>
      <tfoot><tr><th colSpan={4}>{policy ? 'Total du système, taxes comprises' : items.length ? 'Total du système' : 'Montant du devis'}</th><td>{money(policy ? policy.cashTotal : items.length ? systemTotal : quote.amount)}</td></tr></tfoot>
    </DataTable></div>}
    {visible('payment') && <div className="quoteDocumentPayment"><span><b>{quote.payment}</b><small>{quote.monthly}</small></span><span>Total à payer<strong>{money(quote.amount)}</strong></span></div>}
    {policy && <div className="configuredDocumentNote"><p>{policy.documents.indicative && 'Devis indicatif. '}{renderMessage(policy.documents.validityClause, { validity_days: String(policy.quotes.validityDays) })}</p>{visible('services') && <p>{renderMessage(policy.documents.warranty,{warranty_years:String(policy.quotes.warrantyYears)})}<br />{policy.documents.installationTerms}</p>}<p>{policy.quotes.terms}</p>{visible('payment') && <p>{policy.documents.paymentTerms}</p>}{visible('salesRepresentative') && <p>{quote.salesRepresentative || policy.documents.salesSignature}</p>}<p>{policy.documents.footer}</p></div>}
  </DetailCard>
}
