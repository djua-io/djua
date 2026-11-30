import { defaultPaymentDurationMonths, plans } from '../../domain/financing'
import type { QuoteStatus } from '../../domain/quotes'
import { workspaceActor, workspaceStorage } from '../access/workspace'
import { readDemoQuotes } from './quote-access'

export type CustomerQuoteDecision = Extract<QuoteStatus, 'Accepté' | 'Refusé'>

const legacyQuoteId = 'OE-2026-00847'
const legacyQuoteKey = 'djua-quote'
const decisionsKey = 'djua-demo-quote-decisions-v1'
const readLegacyQuote = () => workspaceStorage.get(legacyQuoteKey, {
  status: 'Brouillon' as QuoteStatus,
  payment: 'plan' as 'cash' | 'plan',
  plan: defaultPaymentDurationMonths,
  activities: ['Devis créé depuis le dimensionnement'],
})
const readDecisions = () => workspaceStorage.get<Record<string, CustomerQuoteDecision>>(decisionsKey, {})

export function readDemoQuoteDetails() {
  const legacy = readLegacyQuote()
  const plan = plans.find(plan => plan.months === legacy.plan)
  const decisions = readDecisions()

  return readDemoQuotes().map(quote => {
    const current = quote.id === legacyQuoteId ? {
      ...quote,
      status: legacy.status === 'Brouillon' ? 'Partagé' as const : legacy.status,
      amount: legacy.payment === 'cash' ? 2850 : plan?.total ?? quote.amount,
      payment: legacy.payment === 'cash' ? 'Comptant' : plan ? `${plan.months} mois` : quote.payment,
      monthly: legacy.payment === 'cash' ? 'Paiement unique' : plan ? `${plan.monthly} $ / mois` : quote.monthly,
    } : quote

    const decision = quote.id === legacyQuoteId ? current.status : decisions[quote.id]
    if (decision === 'Accepté') return { ...current, status: decision, action: 'Créer le dossier', actionCopy: 'Passer à l’installation', tone: '' }
    if (decision === 'Refusé') return { ...current, status: decision, action: 'Consulter le devis', actionCopy: 'Refus enregistré', tone: '' }
    if (current.status === 'Partagé') return { ...current, action: 'Enregistrer la décision', actionCopy: 'En attente de la réponse du client', tone: '' }
    return current
  })
}

export function recordDemoQuoteDecision(id: string, decision: CustomerQuoteDecision) {
  const quote = readDemoQuoteDetails().find(quote => quote.id === id)
  if (workspaceActor()?.role === 'technician' || !quote || (quote.status !== 'Finalisé' && quote.status !== 'Partagé')) {
    throw new Error('La décision ne peut pas être enregistrée pour ce devis.')
  }
  if (id === legacyQuoteId) {
    const legacy = readLegacyQuote()
    workspaceStorage.set(legacyQuoteKey, { ...legacy, status: decision, activities: [...legacy.activities, `Devis ${decision.toLowerCase()} par le client`] })
  } else {
    workspaceStorage.set(decisionsKey, { ...readDecisions(), [id]: decision })
  }
  return { ...quote, status: decision }
}

export function recordDemoQuoteActivity(id: string, activity: string) {
  if (id !== legacyQuoteId || workspaceActor()?.role === 'technician') return
  const legacy = readLegacyQuote()
  workspaceStorage.set(legacyQuoteKey, { ...legacy, activities: [...legacy.activities, activity] })
}
