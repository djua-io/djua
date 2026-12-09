import { canCreateQuotes, type QuoteDirectoryEntry, type QuoteStatus, type QuoteLineItem } from '../../domain/quotes'
import type { SizingCustomerContext } from '../../domain/sizing-customer'
import { sizingCustomerName, sizingCustomerError } from '../../domain/sizing-customer'
import { formatSizingNumber, legacyRecommendationKey, sizingRecommendationKey, validSizingRecommendation, type SizingRecommendation } from '../../domain/sizing-recommendation'
import { sizingReviewReasons, technicalReviewError, type TechnicalReviewInput } from '../../domain/sizing-technical'
import { financePayment } from '../../domain/settings'
import { sizingDraftStorage, selectedWorkspaceShop, workspaceActor, workspacePersonName, workspaceStorage } from '../access/workspace'
import { canManageConfiguredQuote, canReadDemoQuote, canReadQuote, quoteShop } from './quote-access'
import { nextDocumentReference, readWorkspaceSettings, readPersonalSettings } from '../settings/data'
import { quoteRecords } from './quote-records'
import { catalogueReviewFacts, quotedSizingEquipment, reviewedEquipment, reviewWithCatalogueFacts } from './technical-equipment'

const key = 'djua-configured-quotes-v1'
export const quotesChanged = 'djua-quotes-changed'
const readAllConfiguredQuotes = (): QuoteDirectoryEntry[] => { const value = workspaceStorage.get<unknown>(key, []); return Array.isArray(value) ? value.filter(q => q && typeof q.id === 'string' && q.policy) : [] }
export const readConfiguredQuotes = () => readAllConfiguredQuotes().filter(canReadQuote)
const writeQuotes = (quotes: QuoteDirectoryEntry[]) => { workspaceStorage.set(key, quotes); if (typeof window !== 'undefined') window.dispatchEvent(new Event(quotesChanged)) }
export function effectiveQuote(quote: QuoteDirectoryEntry, now = new Date()) {
  const days = (now.getTime() - Date.parse(quote.updatedAt || quote.createdAt || '')) / 86400000
  if (quote.status === 'Refusé' && quote.policy?.quotes.archiveRefusedDays && days >= quote.policy.quotes.archiveRefusedDays) return { ...quote, archived: true }
  if (!quote.policy || ['Accepté','Refusé','Expiré'].includes(quote.status)) return quote
  const expiredDraft = quote.status === 'Brouillon' && quote.policy.quotes.draftExpiryDays > 0 && days >= quote.policy.quotes.draftExpiryDays
  const expired = quote.policy.quotes.autoExpire && quote.expiresAt && now.getTime() > Date.parse(quote.expiresAt)
  return expiredDraft || expired ? { ...quote, status: 'Expiré' as const, action: 'Renouveler le devis', actionCopy: 'Validité expirée' } : quote
}
function changeConfiguredQuote(id: string, patch: Pick<Partial<QuoteDirectoryEntry>, 'status' | 'action' | 'actionCopy' | 'expiresAt' | 'validUntil'>) {
  const quotes = readAllConfiguredQuotes(), previous = editableQuote(id)
  if (!previous) throw new Error('Devis introuvable.')
  if (previous.status === 'Accepté' && patch.status !== 'Accepté') throw new Error('Un devis accepté conserve son contenu et son statut.')
  if (patch.status && patch.status !== 'Brouillon' && previous.technicalReview && previous.technicalReview.state !== 'approved') throw new Error('Une validation technique est requise avant de finaliser ce devis.')
  const next = { ...previous, ...patch, updatedAt: new Date().toISOString() }
  writeQuotes(quotes.map(q => q.id === id ? next : q)); return next
}
export function setConfiguredQuoteStatus(id: string, status: QuoteStatus) {
  const current = editableQuote(id)
  if (!current) throw new Error('Devis introuvable.')
  const transitions: Record<QuoteStatus,QuoteStatus[]> = { Brouillon:['Finalisé'], Finalisé:['Partagé','Accepté','Refusé'], Partagé:['Accepté','Refusé'], Accepté:[], Refusé:[], Expiré:[] }
  if (status !== current.status && !transitions[effectiveQuote(current).status].includes(status)) throw new Error('Finalisez le devis avant de le partager ou d’enregistrer la décision du client.')
  return changeConfiguredQuote(id, { status, action: status === 'Accepté' ? 'Créer le dossier' : status === 'Brouillon' ? 'Terminer le devis' : status === 'Finalisé' ? 'Partager au client' : 'Consulter le devis', actionCopy: '' })
}
function editableQuote(id: string) {
  return readAllConfiguredQuotes().find(quote => quote.id === id && canManageConfiguredQuote(quote))
}

function quoteCreationShop() {
  const actor = workspaceActor(), shop = selectedWorkspaceShop(actor)
  if (actor && (!canCreateQuotes(actor.role) || !shop)) throw new Error('Sélectionnez un shop autorisé pour préparer un devis.')
  return shop?.id || 'shop-gombe'
}

export function createConfiguredQuote(payment: 'cash' | 'plan', role: 'admin'|'shop-admin'|'sales'|'technician' = 'sales', sourceId?: string, flow = 'direct') {
  const shopId = quoteCreationShop(), actor = workspaceActor()
  const settings = readWorkspaceSettings(), q = settings.quotes
  if (payment === 'cash' ? !q.cashEnabled : !q.planEnabled) throw new Error('Ce mode de paiement est désactivé par l’organisation.')
  const demoId = sourceId === 'jean' ? 'OE-2026-00847' : sourceId === 'kivu' ? 'OE-2026-00851' : ''
  const source = canReadDemoQuote(demoId) ? quoteRecords[demoId] : undefined
  const customer = source ? { firstName: source.client.split(' ')[0], lastName: source.client.split(' ').slice(1).join(' '), phone: source.phone, email: source.email, commune: 'Gombe', neighborhood: source.address, address: source.address, locationLabel: source.city } as SizingCustomerContext : sizingDraftStorage.get<SizingCustomerContext | null>('djua-sizing-customer-context-v1', null)
  const system = sizingDraftStorage.get<SizingRecommendation | null>(sizingRecommendationKey(sourceId, flow), null)
    ?? sizingDraftStorage.get<SizingRecommendation | null>(legacyRecommendationKey, null)
  if (!customer || !system || !Number.isFinite(system.basePrice) || system.basePrice <= 0) throw new Error('Complétez les coordonnées du client et choisissez un système avant de créer le devis.')
  const customerIssue = sizingCustomerError(customer)
  if (customerIssue) throw new Error(customerIssue)
  if (!validSizingRecommendation(system)) throw new Error('Vérifiez la recommandation technique avant de préparer le devis.')
  if (sourceId === 'nouveau' && !system.technical) throw new Error('Complétez le dimensionnement du site avant de préparer le devis.')
  const date = new Date(), now = date.toISOString(), expires = new Date(date); expires.setDate(expires.getDate() + q.validityDays)
  const records = readAllConfiguredQuotes(), id = nextDocumentReference('quote', [...Object.keys(quoteRecords),...records.map(r => r.id)], undefined, shopId)
  const audience = /entreprise|commerce/i.test(sizingDraftStorage.get<{ locationType?: string }>('djua-project-nouveau', {}).locationType || '') ? 'business' : 'individual'
  const candidates = settings.templates.filter(t => t.active && t.publishedVersion && t.kind === 'quote' && (t.audience === 'all' || t.audience === audience) && (t.payment === 'all' || t.payment === payment))
  const template = candidates.sort((a,b) => Number(b.audience !== 'all') + Number(b.payment !== 'all') - Number(a.audience !== 'all') - Number(a.payment !== 'all'))[0]
  if (!template) throw new Error('Aucun modèle de devis publié ne correspond à ce client et à ce paiement.')
  const convertUnitPrice = (usd: number) => Math.round(usd * settings.documents.exchangeRate * 100) / 100
  if (system.technical && system.technical.solution !== 'solar' && !system.technical.backup) throw new Error('Renseignez les besoins de secours avant de créer ce devis.')
  const items: QuoteLineItem[] = quotedSizingEquipment(system).map(item => ({ ...item, unitPrice: convertUnitPrice(item.unitPrice) }))
  const installationPrice = convertUnitPrice(200) + (q.installationIncluded ? 0 : q.installationFee) + (q.deliveryIncluded ? 0 : q.deliveryFee)
  items.push({ kind: 'installation', name: 'Installation et mise en service', description: 'Pose et raccordement', quantity: 1, unitPrice: installationPrice })
  if (q.accessoriesIncluded) items.push({ kind: 'cables', name: 'Câbles, connectique et supports', description: 'Accessoires de pose', quantity: 1, unitPrice: convertUnitPrice(50) })
  const price = financePayment(items.reduce((subtotal, item) => subtotal + item.quantity * item.unitPrice, 0), q)
  const amount = payment === 'cash' ? price.total : price.totalPayable
  const money = (n: number) => new Intl.NumberFormat('fr-FR',{style:'currency',currency:settings.documents.currency}).format(n)
  const quote: QuoteDirectoryEntry = { id, date: date.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}), validUntil: expires.toLocaleDateString('fr-FR'), expiresAt: expires.toISOString(), createdAt: now, updatedAt: now, client:sizingCustomerName(customer), phone:customer.phone || "",email:customer.email || "",address:customer.address || "",siteAddress:customer.siteAddress,city:customer.siteAddress?.city || customer.commune || "",type:audience === 'business'?'Entreprise':'Maison individuelle',salesRepresentative:actor?.role === 'technician' ? workspacePersonName() : readPersonalSettings(role).name,createdByTechnician:actor?.role === 'technician' || undefined,shopId,salesRepresentativeId:actor?.id,amount,payment:payment === 'cash'?'Comptant':price.duration+' mois',monthly:payment === 'cash'?'Paiement unique':money(price.monthly)+' / mois',status:'Brouillon',action:'Terminer le devis',actionCopy:'Configuration enregistrée',tone:'',system:system.system,
    items, preliminarySizing: system.solution ? true : undefined, technical: system.technical,
    technicalReview: system.technical && sizingReviewReasons(system.technical).length ? { state: 'pending' } : undefined,
    policy:{documents:structuredClone(settings.documents),quotes:structuredClone(q),organization:structuredClone(settings.organization),templateName:template.name,templateVersion:template.publishedVersion,templateFields:[...template.publishedFields],deposit:payment === 'cash'?price.total:price.deposit,monthlyAmount:payment === 'cash'?0:price.monthly,cashTotal:price.total,monthlyBudget:customer.budget?.amount || 0} }
  if (quote.technicalReview) { quote.action = 'Revue technique'; quote.actionCopy = 'À vérifier par un technicien' }
  writeQuotes([quote,...records]); return quote
}
export function extendConfiguredQuote(id: string, days: number) {
  const quote = editableQuote(id)
  if (!quote?.policy?.quotes.extensionAllowed || days < 1 || days > quote.policy.quotes.extensionDays || quote.status === 'Accepté') throw new Error('Prolongation non autorisée pour ce devis.')
  const expires = new Date(Math.max(Date.now(), Date.parse(quote.expiresAt || ''))); expires.setDate(expires.getDate()+days)
  return changeConfiguredQuote(id,{expiresAt:expires.toISOString(),validUntil:expires.toLocaleDateString('fr-FR'),status:quote.status==='Expiré'?'Finalisé':quote.status})
}

export function requestConfiguredQuoteReview(id: string) {
  const previous = editableQuote(id)
  if (!previous?.technical || previous.status !== 'Brouillon' || previous.technicalReview?.state === 'approved') throw new Error('Ce devis ne peut pas être transmis en revue.')
  return saveReviewedQuote({
    ...previous, technicalReview: { state: 'pending' }, updatedAt: new Date().toISOString(),
    action: 'Revue technique', actionCopy: 'À vérifier par un technicien',
  })
}

export function submitConfiguredQuoteReview(id: string, revision: string | undefined, review: TechnicalReviewInput, approve: boolean) {
  const actor = workspaceActor()
  const previous = readConfiguredQuotes().find(quote => quote.id === id)
  const technical = previous?.technical
  if (actor?.role !== 'technician' || !previous?.policy || !technical || previous.status !== 'Brouillon' || previous.technicalReview?.state !== 'pending') {
    throw new Error('Seul un technicien du shop peut traiter une revue en attente.')
  }
  if (previous.updatedAt !== revision) throw new Error('Le devis a changé. Rechargez le dossier avant de poursuivre la revue.')
  const notes = review.notes.trim()
  if (!notes) throw new Error('Ajoutez les conclusions ou les corrections demandées.')
  const at = new Date().toISOString()
  const decision = { author: workspacePersonName(), authorId: actor.id, at, notes }
  if (!approve) return saveReviewedQuote({
    ...previous, technicalReview: { ...decision, state: 'changes' }, updatedAt: at,
    action: 'Corrections demandées', actionCopy: notes,
  })
  const { items, capacity } = reviewedEquipment(technical, review)
  const facts = catalogueReviewFacts(technical, review)
  if (facts.inverterPhase && facts.inverterPhase !== review.phase) throw new Error('La phase de l’onduleur du catalogue ne correspond pas à la phase vérifiée.')
  const checkedReview = reviewWithCatalogueFacts(technical, review, facts)
  const issue = technicalReviewError(technical, checkedReview, capacity)
  if (issue) throw new Error(issue)
  const fromCatalogue = items.map(item => ({ ...item, unitPrice: Math.round(item.unitPrice * previous.policy!.documents.exchangeRate * 100) / 100 }))
  const services = (previous.items ?? []).filter(item => item.kind === 'installation' || item.kind === 'cables' || item.kind === 'mounting')
  const system = [
    capacity.panelsKw > 0 && formatSizingNumber(capacity.panelsKw) + ' kWc',
    capacity.batteryKwh > 0 && formatSizingNumber(capacity.batteryKwh) + ' kWh',
    formatSizingNumber(checkedReview.inverterContinuousKva) + ' kVA',
  ].filter(Boolean).join(' · ')
  return saveReviewedQuote({
    ...quoteWithItems(previous, [...fromCatalogue, ...services]), system, updatedAt: at, preliminarySizing: undefined,
    technicalReview: { ...decision, state: 'approved', checks: structuredClone(checkedReview) },
    action: 'Terminer le devis', actionCopy: 'Revue technique validée',
  })
}

function saveReviewedQuote(next: QuoteDirectoryEntry) {
  writeQuotes(readAllConfiguredQuotes().map(quote => quote.id === next.id ? next : quote))
  return next
}

function quoteWithItems(previous: QuoteDirectoryEntry, items: QuoteLineItem[]) {
 const policy=previous.policy!,payment=financePayment(items.reduce((sum,i)=>sum+i.quantity*i.unitPrice,0),policy.quotes),cash=previous.payment==='Comptant'
 const monthly=new Intl.NumberFormat('fr-FR',{style:'currency',currency:policy.documents.currency}).format(payment.monthly)+' / mois'
 return {...previous,items:structuredClone(items),amount:cash?payment.total:payment.totalPayable,monthly:cash?'Paiement unique':monthly,updatedAt:new Date().toISOString(),policy:{...policy,cashTotal:payment.total,deposit:cash?payment.total:payment.deposit,monthlyAmount:cash?0:payment.monthly},revisions:policy.quotes.keepVersions?[{at:new Date().toISOString(),items:structuredClone(previous.items||[]),amount:previous.amount},...(previous.revisions||[])].slice(0,20):previous.revisions}
}

export function updateConfiguredQuoteItems(id: string, items: QuoteLineItem[], revision?: string) {
 const previous=editableQuote(id)
 if(!previous?.policy)throw new Error('Devis introuvable.')
 if(revision && previous.updatedAt !== revision) throw new Error('Le devis a changé. Actualisez le dossier avant de modifier ses lignes.')
 if(previous.status==='Accepté'||previous.status!=='Brouillon'&&(previous.policy.quotes.finalizedLocked||previous.technicalReview))throw new Error('Ce document est verrouillé.')
 if(!items.length||items.some(i=>!Number.isInteger(i.quantity)||i.quantity<1||!Number.isFinite(i.unitPrice)||i.unitPrice<0))throw new Error('Vérifiez les quantités et les prix.')
 if (JSON.stringify(previous.items) === JSON.stringify(items)) return previous
 const next = quoteWithItems(previous, items)
 if (previous.technicalReview?.state === 'approved') {
   next.technicalReview = { state: 'pending' }
   next.preliminarySizing = true
   next.action = 'Revue technique'
   next.actionCopy = 'Devis modifié après validation'
 }
 return saveReviewedQuote(next)
}
export function duplicateConfiguredQuote(id:string,role:'admin'|'shop-admin'|'sales'|'technician'='sales') {
 const original=editableQuote(id),settings=readWorkspaceSettings()
 if(!original?.policy?.quotes.duplicateAllowed)throw new Error('La duplication n’est pas autorisée pour ce document.')
 const shopId=quoteShop(original) || quoteCreationShop(), actor=workspaceActor()
 const q=settings.quotes,all=readAllConfiguredQuotes(),date=new Date(),expires=new Date(date);expires.setDate(expires.getDate()+q.validityDays)
 const mode=original.payment==='Comptant'?(q.cashEnabled?'cash':'plan'):(q.planEnabled?'plan':'cash')
 const audience=original.type==='Maison individuelle'?'individual':'business'
 const template=settings.templates.filter(t=>t.kind==='quote'&&t.active&&t.publishedVersion&&(t.audience==='all'||t.audience===audience)&&(t.payment==='all'||t.payment===mode)).sort((a,b)=>Number(b.audience!=='all')-Number(a.audience!=='all'))[0]
 if(!template)throw new Error('Aucun modèle actif ne correspond à cette duplication.')
 const rate=settings.documents.exchangeRate/(original.policy.documents.exchangeRate||1)
 const items=(original.items||[]).map(item=>({...item,unitPrice:Math.round(item.unitPrice*rate*100)/100}))
 const amounts=financePayment(items.reduce((sum,item)=>sum+item.quantity*item.unitPrice,0),q)
 const reference=nextDocumentReference('quote',[...Object.keys(quoteRecords),...all.map(q=>q.id)],undefined,shopId)
 const next:QuoteDirectoryEntry={...original,id:reference,shopId,salesRepresentativeId:actor?.id,status:'Brouillon',createdAt:date.toISOString(),updatedAt:date.toISOString(),expiresAt:expires.toISOString(),date:date.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}),validUntil:expires.toLocaleDateString('fr-FR'),archived:false,revisions:[],items,amount:mode==='cash'?amounts.total:amounts.totalPayable,payment:mode==='cash'?'Comptant':q.defaultDuration+' mois',monthly:mode==='cash'?'Paiement unique':new Intl.NumberFormat('fr-FR',{style:'currency',currency:settings.documents.currency}).format(amounts.monthly)+' / mois',action:'Terminer le devis',actionCopy:'Vérifiez les prix copiés du devis d’origine.',salesRepresentative:actor?.role === 'technician' ? workspacePersonName() : readPersonalSettings(role).name,createdByTechnician:actor?.role === 'technician' || undefined,policy:{documents:structuredClone(settings.documents),quotes:structuredClone(q),organization:structuredClone(settings.organization),templateName:template.name,templateVersion:template.publishedVersion,templateFields:[...template.publishedFields],deposit:mode==='cash'?amounts.total:amounts.deposit,monthlyAmount:mode==='cash'?0:amounts.monthly,cashTotal:amounts.total,monthlyBudget:original.policy.monthlyBudget}}
 if (original.technicalReview) {
   next.technicalReview = { state: 'pending' }
   next.preliminarySizing = true
   next.action = 'Revue technique'
   next.actionCopy = 'À vérifier par un technicien'
 }
 writeQuotes([next,...all]);return next
}
