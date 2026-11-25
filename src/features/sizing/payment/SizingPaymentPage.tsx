import type { SettingsRole } from '../../../domain/settings'
import { useWorkspaceSettings } from '../../settings/preferences'
import { createConfiguredQuote } from '../../quotes'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, CreditCard, SolarPanel } from 'lucide-react'
import { type PaymentMode } from '../../../domain/financing'
import { sizingSystemSummary, type Appliance } from '../../../domain/sizing'
import { sizingDraftStorage } from '../../../features/access/workspace'
import { Button, ChoiceGroup, DetailCard, DetailLayout, Page } from '../../../shared/ui'
import { readSizingPaymentMode, saveSizingPaymentMode } from './payment-repository'
import './sizing-payment.css'

/** Select a payment mode; the monthly duration belongs to the system, not this form. */
export function SizingPaymentPage({role = 'sales'}: {role?:SettingsRole}) {
  const navigate = useNavigate()
  const { id } = useParams()
  const { search } = useLocation()
  const flowQuery = new URLSearchParams(search).get('flow') === 'building' ? '?flow=building' : ''
  const settings = useWorkspaceSettings()
  const [error, setError] = useState('')
  const [payment, setPayment] = useState<PaymentMode>(() => { const mode=readSizingPaymentMode(); return mode==='cash' && settings.quotes.cashEnabled || mode==='plan' && settings.quotes.planEnabled ? mode : settings.quotes.cashEnabled ? 'cash' : 'plan' })
  const [items] = useState(() => sizingDraftStorage.get<Appliance[]>('djua-items', []))
  const { daily, solarKw, batteryCapacity, inverterKva } = sizingSystemSummary(items, settings.sizing)
  const number = (value: number) => value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
  const selectPayment = (value: string) => {
    const mode: PaymentMode = value === 'cash' ? 'cash' : 'plan'
    saveSizingPaymentMode(mode)
    setPayment(mode)
  }
  const createQuote = () => {
    try { saveSizingPaymentMode(payment); const quote = createConfiguredQuote(payment,role,id); navigate('/devis/' + encodeURIComponent(quote.id)) } catch(cause) { setError(cause instanceof Error ? cause.message : 'Création impossible.') }
  }
  return <Page className="sizingPaymentPage" title="Préparer l’option de paiement" sub="Choisissez le mode de règlement à retenir pour le devis.">
    <DetailLayout sidebarLabel="Système proposé" sidebar={<DetailCard title="Système proposé" meta={<SolarPanel size={20} />}>
      <dl className="detailFacts sizingPaymentFacts"><dt>Panneaux solaires</dt><dd>{number(solarKw)} kWc</dd><dt>Batterie LiFePO₄</dt><dd>{number(batteryCapacity)} kWh</dd><dt>Onduleur hybride</dt><dd>{number(inverterKva)} kVA</dd><dt>Consommation retenue</dt><dd>{number(daily)} kWh / jour</dd></dl>
    </DetailCard>}>
      <DetailCard title="Comment le client souhaite-t-il payer ?" meta={<CreditCard size={20} />}>
        <ChoiceGroup label="Mode de paiement" value={payment} onChange={selectPayment} options={[...(settings.quotes.cashEnabled ? [{ value: 'cash', label: 'Paiement comptant' }] : []), ...(settings.quotes.planEnabled ? [{ value: 'plan', label: 'Paiement mensuel' }] : [])]} />
        <div className="sizingPaymentSelection" role="status">
          {payment === 'cash' ? <CreditCard size={22} /> : <CalendarDays size={22} />}
          <div><b>{payment === 'cash' ? 'Un règlement unique' : 'Paiement chaque mois'}</b><p>{payment === 'cash' ? 'Le client règle le devis en une seule fois, sans mensualités.' : 'Durée définie automatiquement par le système : ' + settings.quotes.defaultDuration + ' mois.'}</p></div>
        </div>
      </DetailCard>
      {error && <p role="alert">{error}</p>}<div className="sizingPaymentActions"><Button secondary type="button" onClick={() => navigate('/dimensionnements/' + (id || 'jean') + '/recommandation' + flowQuery)}><ArrowLeft size={16} />Retour à la recommandation</Button><Button type="button" onClick={createQuote}>Créer le devis<ArrowRight size={18} /></Button></div>
    </DetailLayout>
  </Page>
}
