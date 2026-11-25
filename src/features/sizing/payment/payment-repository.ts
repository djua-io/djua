import { readWorkspaceSettings } from '../../settings/data'
import { defaultPaymentDurationMonths, systemPaymentSelection, type PaymentMode, type QuotePaymentSelection } from '../../../domain/financing'
import type { QuoteStatus } from '../../../domain/quotes'
import { sizingDraftStorage } from '../../../features/access/workspace'

type QuoteDraft = QuotePaymentSelection & { status: QuoteStatus; activities: string[] }
const key = 'djua-sizing-payment-v2'
const readDraft = () => sizingDraftStorage.get<QuoteDraft>(key, { status: 'Brouillon', payment: 'plan', plan: defaultPaymentDurationMonths, activities: ['Devis créé depuis le dimensionnement'] })

export function readSizingPaymentMode(): PaymentMode {
  const stored=sizingDraftStorage.get<QuoteDraft | null>(key,null)
  return stored ? stored.payment === 'cash' ? 'cash' : 'plan' : readWorkspaceSettings().quotes.defaultMode === 'cash' ? 'cash' : 'plan'
}

/** Persist synchronously before navigating to the quote, preserving its status and history. */
export function saveSizingPaymentMode(payment: PaymentMode) {
  const draft = { ...systemPaymentSelection(readDraft(), payment), plan: readWorkspaceSettings().quotes.defaultDuration }
  sizingDraftStorage.set(key, draft)
}
