import type { SettingsRole } from '../../../domain/settings'
import { useWorkspaceSettings } from '../../settings/preferences'
import { createConfiguredQuote, quotedSizingEquipment } from '../../quotes'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CreditCard, SolarPanel } from 'lucide-react'
import { type PaymentMode } from '../../../domain/financing'
import { sizing, type Appliance } from '../../../domain/sizing'
import { sizingCustomerError, type SizingCustomerContext } from '../../../domain/sizing-customer'
import { preliminarySizingText } from '../../../domain/quotes'
import { formatSizingSiteAddress } from '../../../domain/sizing-site-address'
import { formatSizingNumber as number, legacyRecommendationKey, sizingRecommendationKey, sizingSolutions, solutionRequiresGrid, validSizingRecommendation, type SizingRecommendation } from '../../../domain/sizing-recommendation'
import { sizingReviewReasons } from '../../../domain/sizing-technical'
import { sizingDraftStorage } from '../../../features/access/workspace'
import { Button, DetailCard, DetailLayout, Page } from '../../../shared/ui'
import { IllustratedChoices, type IllustratedOption } from '../IllustratedChoices'
import { readSizingPaymentMode, saveSizingPaymentMode } from './payment-repository'
import { readSizingElectricity } from '../electricity/sizing-electricity-draft'
import { SIZING_CUSTOMER_CONTEXT_KEY } from '../customer-details/SizingCustomerDetailsPage'
import { readSizingSite } from '../installation-site/sizing-site-draft'
import { readSizingFlow, sizingCustomerPath, sizingRecommendationPath } from '../sizing-flow'
import cashArt from './illustrations/cash-payment.png'
import monthlyArt from './illustrations/monthly-payment.png'
import './sizing-payment.css'

/** Select a payment mode; the monthly duration belongs to the system, not this form. */
export function SizingPaymentPage({role = 'sales'}: {role?:SettingsRole}) {
  const navigate = useNavigate()
  const { id } = useParams()
  const { search } = useLocation()
  const flow = readSizingFlow(search)
  const isNewSizing = id === 'nouveau'
  const settings = useWorkspaceSettings()
  const [error, setError] = useState('')
  const [payment, setPayment] = useState<PaymentMode>(() => { const mode=readSizingPaymentMode(); return mode==='cash' && settings.quotes.cashEnabled || mode==='plan' && settings.quotes.planEnabled ? mode : settings.quotes.cashEnabled ? 'cash' : 'plan' })
  const [items] = useState(() => sizingDraftStorage.get<Appliance[]>('djua-items', []))
  const daily = sizing(items).daily / 1000
  const system = sizingDraftStorage.get<SizingRecommendation | null>(sizingRecommendationKey(id, flow), null)
    ?? sizingDraftStorage.get<SizingRecommendation | null>(legacyRecommendationKey, null)
  const gridRequired = system?.solution && solutionRequiresGrid(system.solution)
  const reviewRequired = system?.technical && sizingReviewReasons(system.technical).length > 0
  const canCreate = Boolean(system && validSizingRecommendation(system) && !(isNewSizing && gridRequired && readSizingElectricity(flow).connected === 'no'))
  if (isNewSizing) {
    if (!system?.technical) return <Navigate replace to={sizingRecommendationPath(flow)} />
    const customer = sizingDraftStorage.get<SizingCustomerContext | null>(SIZING_CUSTOMER_CONTEXT_KEY, null)
    if (!customer || sizingCustomerError(customer) || customer.address !== formatSizingSiteAddress(readSizingSite(flow).address)) return <Navigate replace to={sizingCustomerPath(flow)} />
  }
  const selectPayment = (mode: PaymentMode) => {
    saveSizingPaymentMode(mode)
    setPayment(mode)
  }
  const paymentOptions: IllustratedOption<PaymentMode>[] = []
  if (settings.quotes.cashEnabled) paymentOptions.push({ value: 'cash', label: 'Paiement comptant', image: cashArt, detail: 'Un seul règlement' })
  if (settings.quotes.planEnabled) paymentOptions.push({ value: 'plan', label: 'Paiement mensuel', image: monthlyArt, detail: `${settings.quotes.defaultDuration} mensualités` })
  const createQuote = () => {
    if (!canCreate) return
    try { saveSizingPaymentMode(payment); const quote = createConfiguredQuote(payment,role,id,flow); navigate('/devis/' + encodeURIComponent(quote.id)) } catch(cause) { setError(cause instanceof Error ? cause.message : 'Création impossible.') }
  }
  return <Page className="sizingPaymentPage" title="Préparer l’option de paiement" sub="Choisissez le mode de règlement à retenir pour le devis.">
    <DetailLayout sidebarLabel="Système proposé" sidebar={<DetailCard title="Système proposé" meta={<SolarPanel size={20} />}>
      {system && canCreate ? <><dl className="detailFacts sizingPaymentFacts">
        {system.solution && <><dt>Solution retenue</dt><dd>{sizingSolutions[system.solution].title}</dd></>}
        {quotedSizingEquipment(system).map(item => <div className="sizingPaymentFact" key={item.kind}><dt>{item.name}</dt><dd>{item.kind === 'panels' || item.kind === 'battery' ? `${item.quantity} × ` : ''}{item.catalogueProduct ? item.description : item.details}</dd></div>)}
        <dt>Consommation retenue</dt><dd>{number(daily)} kWh / jour</dd>
      </dl>{system.solution && <p className="detailCardNote">{preliminarySizingText}</p>}{reviewRequired && <p className="detailCardNote">Ce devis restera en brouillon jusqu’à la revue d’un technicien.</p>}</> : <p className="detailCardNote">Revenez à la recommandation pour choisir une solution adaptée au site.</p>}
    </DetailCard>}>
      <DetailCard title="Comment le client souhaite-t-il payer ?" meta={<CreditCard size={20} />}>
        <IllustratedChoices label="Mode de paiement" value={payment} onChange={selectPayment} options={paymentOptions} />
      </DetailCard>
      {error && <p role="alert">{error}</p>}<div className="sizingPaymentActions"><Button secondary type="button" onClick={() => navigate(isNewSizing ? sizingCustomerPath(flow) : sizingRecommendationPath(flow, id || 'jean'))}><ArrowLeft size={16} />{isNewSizing ? 'Retour aux coordonnées' : 'Retour à la recommandation'}</Button><Button type="button" disabled={!canCreate} onClick={createQuote}>Créer le devis<ArrowRight size={18} /></Button></div>
    </DetailLayout>
  </Page>
}
