import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, BatteryCharging, Bookmark, CheckCircle2, ChevronDown, Lightbulb, Plug, SunMedium, Zap } from 'lucide-react'
import { sizing, type Appliance } from '../../../domain/sizing'
import { sizingCustomerName, type SizingCustomerContext } from '../../../domain/sizing-customer'
import { electricityConnections, electricityOutages, electricityProviders, type SizingElectricity } from '../../../domain/sizing-electricity'
import { formatSizingNumber as number, recommendedSizingSolution, sizeRecommendation, sizingRecommendationKey, sizingSolutions, solutionRequiresGrid, type SizingRecommendation, type SizingSolution } from '../../../domain/sizing-recommendation'
import { sizingDraftStorage as store } from '../../access/workspace'
import { Button, DetailCard } from '../../../shared/ui'
import { useWorkspaceSettings } from '../../settings/preferences'
import { SizingCustomerSummary } from '../customer-details/SizingCustomerSummary'
import { SIZING_CUSTOMER_CONTEXT_KEY } from '../customer-details/SizingCustomerDetailsPage'
import { SizingSiteSummary } from '../installation-site/SizingSiteSummary'
import { readSizingSite } from '../installation-site/sizing-site-draft'
import { readSizingElectricity } from '../electricity/sizing-electricity-draft'
import { readSizingFlow, sizingNeedsPath } from '../sizing-flow'
import batteryArt from './illustrations/battery-backup.png'
import hybridArt from './illustrations/solar-battery.png'
import solarArt from './illustrations/solar-only.png'
import adviceArt from './illustrations/solar-advice.png'
import './sizing-recommendation.css'

type Objective = SizingSolution | 'advice'

const objectiveCards: { id: Objective; title: string; subtitle: string; image: string }[] = [
  { id: 'backup', ...sizingSolutions.backup, image: batteryArt },
  { id: 'hybrid', ...sizingSolutions.hybrid, image: hybridArt },
  { id: 'solar', ...sizingSolutions.solar, image: solarArt },
  { id: 'advice', title: 'Conseillez-moi', subtitle: 'Trouver une solution adaptée au réseau et aux usages.', image: adviceArt },
]

function powerFacts(electricity: SizingElectricity) {
  const measure = (value: string, unit: string) => value === '' ? '' : `${number(Number(value))} ${unit}`
  const rows: [string, string][] = [['Raccordé au réseau', electricity.connected === 'yes' ? 'Oui' : 'Non']]
  if (electricity.connected === 'yes') rows.push(
    ['Fournisseur', electricity.provider === 'other' ? electricity.otherProvider.trim() || 'Autre' : electricity.provider && electricityProviders[electricity.provider]],
    ['Raccordement', electricity.connection && electricityConnections[electricity.connection]],
    ['Courant disponible', measure(electricity.dailyHours, 'h / jour')],
    ['Facture réseau', measure(electricity.monthlyBill, '$ / mois')],
    ['Consommation réseau', measure(electricity.monthlyUse, 'kWh / mois')],
    ['Coupures', electricity.outages && electricityOutages[electricity.outages]],
  )
  return rows.filter(([, value]) => value)
}

function recommendationReason(solution: SizingSolution, electricity: SizingElectricity | null) {
  if (solution === 'backup') return 'Le réseau recharge les batteries, qui prennent le relais pendant les coupures.'
  if (solution === 'solar') return 'Les panneaux couvrent une partie des usages de jour. Le site reste raccordé au réseau pour le reste de la consommation.'
  if (electricity?.connected === 'no') return 'Le site est hors réseau. Les panneaux produisent en journée et les batteries alimentent les usages quand le soleil baisse.'
  return 'Les panneaux couvrent les usages de jour et les batteries prennent le relais le soir ou pendant les coupures.'
}

export function RecommendationPage({ project }: { project: { company: boolean; customerName: string; locationName: string; city: string } }) {
  const navigate = useNavigate()
  const { search } = useLocation()
  const { id } = useParams()
  const flow = readSizingFlow(search)
  const flowQuery = flow === 'building' ? '?flow=building' : ''
  const draftKey = sizingRecommendationKey(id, flow)
  const [items] = useState(() => store.get<Appliance[]>('djua-items', []))
  const policy = useWorkspaceSettings()
  const energy = sizing(items)
  const customer = id === 'nouveau' ? store.get<SizingCustomerContext | null>(SIZING_CUSTOMER_CONTEXT_KEY, null) : null
  const site = id === 'nouveau' ? readSizingSite(flow) : null
  const electricity = id === 'nouveau' ? readSizingElectricity(flow) : null
  const [objective, setObjective] = useState<Objective>(() => store.get<SizingRecommendation | null>(draftKey, null)?.objective ?? 'advice')
  const [showCalculation, setShowCalculation] = useState(false)
  const [status, setStatus] = useState('')
  const dayWh = Math.max(0, energy.daily - energy.night)
  const advice = recommendedSizingSolution(electricity, dayWh)
  const selected = objective === 'advice' ? advice : objective
  const system = sizeRecommendation(selected, energy, policy.sizing)
  const requiresGrid = solutionRequiresGrid(selected)
  const unavailable = electricity?.connected === 'no' && requiresGrid
  const reserve = system.autonomyHours > 0 ? `≈ ${number(system.autonomyHours)} h` : 'Sans stockage'
  const gridRole = requiresGrid ? 'Réseau nécessaire' : electricity?.connected === 'yes' ? 'Appoint du réseau' : 'Autonomie possible'
  const summaryTitle = customer ? sizingCustomerName(customer) : project.company ? project.customerName : project.locationName
  const siteLabel = customer?.locationLabel || project.city
  const daily = `${number(energy.daily / 1000)} kWh / jour`
  const saveRecommendation = (goToPayment: boolean) => {
    if (unavailable) return
    try {
      store.set(draftKey, { ...system, objective })
      if (goToPayment) navigate(`/dimensionnements/${id || 'jean'}/paiement${flowQuery}`)
      else setStatus('Choix enregistré dans le dimensionnement.')
    } catch {
      setStatus('Impossible d’enregistrer le choix dans ce navigateur.')
    }
  }

  return <section className="page recommendationPage">
    <div className="recommendationHeading">
      <h1>Proposition de solution énergétique</h1>
      <p>{summaryTitle} · {items.reduce((count, item) => count + item.quantity, 0)} appareils · {daily}{siteLabel && ` · ${siteLabel}`}</p>
    </div>
    <div className="recommendationLayout">
      <div className="recommendationMain">
        <section className="recommendationCard configurationCard" aria-labelledby="sizing-objective-title">
          <h2 id="sizing-objective-title">Quelle solution le client envisage-t-il ?</h2>
          <div className="configurationOptions">
            {objectiveCards.map(card => <button type="button" key={card.id} aria-pressed={objective === card.id} onClick={() => { setObjective(card.id); setStatus('') }} className={`configurationOption${objective === card.id ? ' selected' : ''}`}>
              {objective === card.id && <CheckCircle2 className="configurationCheck" size={20} />}
              <img className="configurationArtwork" src={card.image} alt="" />
              <b>{card.title}</b><small>{card.subtitle}</small>
            </button>)}
          </div>
          {objective === 'advice' && <div className="recommendationAdvice" role="status"><Lightbulb size={20} /><div><strong>Suggestion Djúa · {sizingSolutions[advice].title}</strong><p>{recommendationReason(advice, electricity)}</p></div></div>}
          {unavailable && <p className="recommendationAdvice" role="status"><Plug size={20} />Cette solution nécessite un raccordement au réseau. Pour ce site, sélectionnez Solaire + batteries.</p>}
        </section>
        <section className="systemMetrics" aria-label="Caractéristiques de la solution">
          <div><i className="orange"><Zap size={24} /></i><span><small>Production solaire estimée</small><strong>{system.panelCount ? `${number(system.production)} kWh / jour` : 'Sans panneaux'}</strong></span></div>
          <div><i className="green"><SunMedium size={24} /></i><span><small>Puissance solaire</small><strong>{number(system.solarKw)} kWc</strong></span></div>
          <div><i className="green"><BatteryCharging size={24} /></i><span><small>Réserve batterie</small><strong>{reserve}</strong>{system.batteryKwh > 0 && <em>{number(system.batteryKwh)} kWh</em>}</span></div>
          <div><i><Plug size={24} /></i><span><small>Onduleur</small><strong>{number(system.inverterKva)} kVA</strong></span></div>
        </section>
        <section className={`recommendationCard detailsCard${showCalculation ? ' isOpen' : ''}`}>
          <button type="button" className="detailsToggle" aria-expanded={showCalculation} onClick={() => setShowCalculation(!showCalculation)}><span>Comment l’expliquer au client ?</span><span>{showCalculation ? 'Masquer les éléments' : 'Voir les éléments de calcul'}<ChevronDown size={17} /></span></button>
          {showCalculation && <div className="detailsContent"><div className="calculationSummary"><h3>Résumé du calcul</h3><dl>
            <div><dt>Consommation quotidienne</dt><dd>{daily}</dd></div>
            <div><dt>Part des usages ciblée par le solaire</dt><dd>{system.solarShare} %</dd></div>
            <div><dt>Rôle du réseau</dt><dd>{gridRole}</dd></div>
            {system.panelCount > 0 && <><div><dt>Marge de sécurité</dt><dd>{policy.sizing.safetyMargin} %</dd></div><div><dt>Énergie solaire cible</dt><dd>{number(system.solarTarget)} kWh / jour</dd></div><div><dt>Panneaux proposés</dt><dd>{system.panelCount} × {system.panelWatts} W</dd></div></>}
            {system.batteryKwh > 0 && <div><dt>Capacité de stockage</dt><dd>{number(system.batteryKwh)} kWh</dd></div>}
          </dl></div></div>}
        </section>
        {status && <p role="status">{status}</p>}
        <footer className="recommendationQuoteActions"><Button secondary disabled={unavailable} onClick={() => saveRecommendation(false)}><Bookmark size={16} />Enregistrer comme brouillon</Button><Button disabled={unavailable} onClick={() => saveRecommendation(true)}>Passer aux options de paiement <ArrowRight size={18} /></Button></footer>
      </div>
      <aside className="recommendationRail">
        <section className="railCard energySummary">
          <div className="railTitle"><h2>Besoins retenus</h2><button onClick={() => navigate(id === 'nouveau' ? sizingNeedsPath(flow) : `/dimensionnements/${id || 'jean'}/appareils`)}>Modifier</button></div>
          <dl>{customer && <SizingCustomerSummary customer={customer} />}<div><dt>Consommation quotidienne</dt><dd>{daily}</dd></div><div><dt>Pic de puissance estimé</dt><dd>{number(energy.peak / 1000)} kW</dd></div><div><dt>Solution retenue</dt><dd>{sizingSolutions[selected].title}</dd></div><div><dt>Rôle du réseau</dt><dd>{gridRole}</dd></div></dl>
        </section>
        {electricity?.connected && <DetailCard className="sizingSiteSummary" title="Réseau électrique" meta={<Plug size={19} />}><dl className="sizingSiteFacts">{powerFacts(electricity).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></DetailCard>}
        {site && <SizingSiteSummary site={site} />}
      </aside>
    </div>
  </section>
}
