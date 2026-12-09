import { useNavigate } from 'react-router-dom'
import { CalendarClock, Check, CircleCheck, CircleX, Clock, FolderOpen, MapPin, SolarPanel, X } from 'lucide-react'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { Button } from '../../shared/ui'
import type { CustomerQuoteDecision } from './demo-quotes'

export function QuoteDecisionFollowup({ quote, readOnly, canCreateCommissioning = !readOnly, onDecision }: {
  quote: QuoteDirectoryEntry
  readOnly: boolean
  canCreateCommissioning?: boolean
  onDecision: (decision: CustomerQuoteDecision) => void
}) {
  const navigate = useNavigate()
  const accepted = quote.status === 'Accepté'
  const refused = quote.status === 'Refusé'
  const pending = !accepted && !refused
  const decision = accepted ? 'Accepté' : refused ? 'Refusé' : 'En attente'
  const summary = [
    { icon: accepted ? CircleCheck : refused ? CircleX : Clock, label: 'Décision du client', value: decision, tone: accepted ? 'green' : refused ? 'red' : 'orange' },
    { icon: SolarPanel, label: 'Système proposé', value: quote.system || 'Système enregistré', tone: 'orange' },
    { icon: CalendarClock, label: 'Modalités de paiement', value: quote.payment, detail: quote.monthly, tone: 'blue' },
    { icon: MapPin, label: 'Site d’installation', value: quote.city, detail: quote.address, tone: 'purple' },
  ]

  return <section className="workflowOutcomeCard">
    <header>
      <h2>{accepted ? 'Prêt pour l’installation' : 'Suivi du devis'}</h2>
      <p>{accepted ? 'Les informations essentielles pour organiser la mise en service.' : 'Récapitulatif de la proposition commerciale.'}</p>
    </header>
    <div className="workflowOutcomeFacts">
      {summary.map(({ icon: Icon, label, value, detail, tone }) => <article key={label}>
        <i className={tone}><Icon size={19} /></i>
        <span><small>{label}</small><b>{value}</b>{detail && <em>{detail}</em>}</span>
      </article>)}
    </div>
    <section className={`workflowOutcomeNotice${pending ? ' quoteDecisionPending' : refused ? ' quoteDecisionRefused' : ''}`}>
      <i>{accepted ? <Check size={25} /> : refused ? <X size={25} /> : <Clock size={23} />}</i>
      <div>
        <h2 aria-live="polite">{accepted ? 'Le devis a été accepté' : refused ? 'Le devis a été refusé' : 'En attente de la réponse du client'}</h2>
        <p>{accepted ? `${quote.client} a accepté ce devis.` : refused ? `${quote.client} a refusé ce devis.` : `Enregistrez la décision de ${quote.client} sur ce devis.`}</p>
        {!refused && (accepted ? canCreateCommissioning : !readOnly) && <div>
          <Button onClick={() => accepted ? navigate(`/mise-en-service?devis=${encodeURIComponent(quote.id)}`) : onDecision('Accepté')}>
            {accepted ? <FolderOpen size={18} /> : <Check size={18} />}
            {accepted ? 'Créer le dossier d’installation' : 'Marquer comme accepté'}
          </Button>
          {pending && <Button secondary onClick={() => onDecision('Refusé')}><X size={18} />Marquer comme refusé</Button>}
        </div>}
      </div>
    </section>
  </section>
}
