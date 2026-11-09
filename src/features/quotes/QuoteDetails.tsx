import { CalendarDays, FileText, UserRound } from 'lucide-react'
import type { QuoteDirectoryEntry, QuoteLineItem } from '../../domain/quotes'
import { DataTable, DetailCard, TableEmptyState } from '../../shared/ui'
import solarPanelsProduct from '../../assets/solar-panels-product.png'
import batteryProduct from '../../assets/battery-product.png'
import inverterProduct from '../../assets/inverter-product.png'
import installationServiceKit from '../../assets/installation-service-kit.png'
import solarCableKit from '../../assets/solar-cable-kit.png'
import solarMountingKit from '../../assets/solar-mounting-kit.png'
import './quote-details.css'

const images: Record<QuoteLineItem['kind'], string> = { panels: solarPanelsProduct, battery: batteryProduct, inverter: inverterProduct, installation: installationServiceKit, cables: solarCableKit, mounting: solarMountingKit }
const money = (amount: number) => amount.toLocaleString('fr-FR') + ' $'

/** Read-only commercial document, shared with downstream commissioning details. */
export function QuoteDetails({ quote, reference, client }: { quote?: QuoteDirectoryEntry; reference: string; client: string }) {
  if (!quote) return <DetailCard title={'Devis ' + reference} className="quoteDocumentCard"><TableEmptyState icon={FileText} title="Devis d’origine indisponible" description={`Le devis ${reference} de ${client} n’est pas chargé dans cette démonstration. Son contenu apparaîtra ici dès qu’il sera disponible.`} /></DetailCard>
  const items = quote.items || []
  const systemTotal = items.reduce((total, item) => total + item.quantity * item.unitPrice, 0)
  return <DetailCard title={'Devis ' + quote.id} meta={quote.source === 'demo' && <span>Démonstration</span>} className="quoteDocumentCard">
    <div className="quoteDocumentMeta"><span><UserRound size={18} /><span><b>{quote.client}</b><small>{quote.type}</small></span></span><span><CalendarDays size={18} /><span><small>Date du devis</small><b>{quote.date}</b></span></span></div>
    <div className="quoteDocumentTableScroll"><DataTable className="quoteDocumentTable" aria-label={'Détail du devis ' + quote.id}>
      <thead><tr><th>Élément</th><th>Détails</th><th>Qté</th><th>Prix unitaire</th><th>Total</th></tr></thead>
      <tbody>{items.length ? items.map(item => <tr key={item.kind}><td><div className="quoteDocumentItem"><img src={images[item.kind]} alt="" /><span><b>{item.name}</b>{item.details && <small>{item.details}</small>}</span></div></td><td>{item.description}</td><td>{item.quantity}</td><td>{money(item.unitPrice)}</td><td><b>{money(item.quantity * item.unitPrice)}</b></td></tr>) : <tr><td><b>Système solaire et prestations</b></td><td>Détail des équipements non renseigné dans le devis chargé.</td><td>—</td><td>—</td><td><b>{money(quote.amount)}</b></td></tr>}</tbody>
      <tfoot><tr><th colSpan={4}>{items.length ? 'Total du système' : 'Montant du devis'}</th><td>{money(items.length ? systemTotal : quote.amount)}</td></tr></tfoot>
    </DataTable></div>
    <div className="quoteDocumentPayment"><span><b>{quote.payment}</b><small>{quote.monthly}</small></span><span>Total à payer<strong>{money(quote.amount)}</strong></span></div>
  </DetailCard>
}
