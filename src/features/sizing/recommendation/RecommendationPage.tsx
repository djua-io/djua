import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Bookmark, CheckCircle2, Lightbulb, Plug } from 'lucide-react'
import { sizing, type Appliance } from '../../../domain/sizing'
import type { SizingElectricity } from '../../../domain/sizing-electricity'
import { hasSizingSiteAddress } from '../../../domain/sizing-site-address'
import { recommendedSizingSolution, sizeRecommendation, sizingRecommendationKey, sizingSolutions, solutionRequiresGrid, type SizingRecommendation, type SizingSolution } from '../../../domain/sizing-recommendation'
import { sizingDraftStorage as store } from '../../access/workspace'
import { Button } from '../../../shared/ui'
import { useWorkspaceSettings } from '../../settings/preferences'
import { SizingSiteSummary } from '../installation-site/SizingSiteSummary'
import { readSizingSite } from '../installation-site/sizing-site-draft'
import { readSizingElectricity } from '../electricity/sizing-electricity-draft'
import { readSizingFlow, sizingCustomerPath, sizingNeedsPath, sizingPaymentPath, sizingSitePath } from '../sizing-flow'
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

function recommendationReason(solution: 'solar' | 'hybrid', electricity: SizingElectricity | null) {
  if (solution === 'solar') return 'Les appareils sont utilisés en journée. Les panneaux peuvent réduire la consommation du réseau pendant ces heures.'
  if (electricity?.connected === 'no') return 'Le site est hors réseau. Les panneaux produisent en journée et les batteries alimentent les usages quand le soleil baisse.'
  return 'Les panneaux couvrent les usages de jour et les batteries prennent le relais le soir ou pendant les coupures.'
}

export function RecommendationPage({ project }: { project: { company: boolean; customerName: string; locationName: string; city: string } }) {
  const navigate = useNavigate()
  const { search } = useLocation()
  const { id } = useParams()
  const flow = readSizingFlow(search)
  const isNewSizing = id === 'nouveau'
  const draftKey = sizingRecommendationKey(id, flow)
  const [items] = useState(() => store.get<Appliance[]>('djua-items', []))
  const policy = useWorkspaceSettings()
  const energy = sizing(items)
  const site = isNewSizing ? readSizingSite(flow) : null
  const electricity = isNewSizing ? readSizingElectricity(flow) : null
  const [objective, setObjective] = useState<Objective>(() => store.get<SizingRecommendation | null>(draftKey, null)?.objective ?? 'advice')
  const [status, setStatus] = useState('')
  if (site && (!hasSizingSiteAddress(site.address) || !electricity?.connected)) return <Navigate replace to={sizingSitePath(flow)} />
  if (isNewSizing && energy.daily <= 0) return <Navigate replace to={sizingNeedsPath(flow)} />

  const advice = recommendedSizingSolution(electricity, energy)
  const selected = objective === 'advice' ? advice : objective
  const unavailable = electricity?.connected === 'no' && solutionRequiresGrid(selected)
  const applianceCount = items.reduce((count, item) => count + item.quantity, 0)
  const summaryTitle = project.company ? project.customerName : project.locationName
  const saveRecommendation = (continueFlow: boolean) => {
    if (unavailable) return
    try {
      store.set(draftKey, { ...sizeRecommendation(selected, energy, policy.sizing), objective })
      if (continueFlow) navigate(isNewSizing ? sizingCustomerPath(flow) : sizingPaymentPath(flow, id || 'jean'))
      else setStatus('Choix enregistré dans le dimensionnement.')
    } catch {
      setStatus('Impossible d’enregistrer le choix dans ce navigateur.')
    }
  }

  return <section className="page recommendationPage">
    <div className="recommendationHeading">
      <h1>Proposition de solution énergétique</h1>
      {!isNewSizing && <p>{summaryTitle}{project.city && ` · ${project.city}`}</p>}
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
        {status && <p role="status">{status}</p>}
        <footer className="recommendationQuoteActions"><Button secondary disabled={unavailable} onClick={() => saveRecommendation(false)}><Bookmark size={16} />Enregistrer comme brouillon</Button><Button disabled={unavailable} onClick={() => saveRecommendation(true)}>{isNewSizing ? 'Continuer vers les coordonnées' : 'Passer aux options de paiement'} <ArrowRight size={18} /></Button></footer>
      </div>
      <aside className="recommendationRail">
        <section className="railCard energySummary">
          <div className="railTitle"><h2>Besoins retenus</h2><button onClick={() => navigate(isNewSizing ? sizingNeedsPath(flow) : `/dimensionnements/${id || 'jean'}/appareils`)}>Modifier</button></div>
          <dl><div><dt>Appareils à alimenter</dt><dd>{applianceCount}</dd></div>{!unavailable && <div><dt>Solution retenue</dt><dd>{sizingSolutions[selected].title}</dd></div>}</dl>
        </section>
        {site && <SizingSiteSummary site={site} electricity={electricity ?? undefined} />}
      </aside>
    </div>
  </section>
}
