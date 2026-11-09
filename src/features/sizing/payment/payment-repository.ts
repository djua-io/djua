import { defaultPaymentDurationMonths, systemPaymentSelection, type PaymentMode, type QuotePaymentSelection } from '../../../domain/financing'
import type { QuoteStatus } from '../../../domain/quotes'
import { browserStorage } from '../../../shared/lib/browser-storage'

type QuoteDraft = QuotePaymentSelection & { status: QuoteStatus; activities: string[] }
const key = 'djua-quote'
const readDraft = () => browserStorage.get<QuoteDraft>(key, { status: 'Brouillon', payment: 'plan', plan: defaultPaymentDurationMonths, activities: ['Devis créé depuis le dimensionnement'] })

export function readSizingPaymentMode(): PaymentMode {
  return readDraft().payment === 'cash' ? 'cash' : 'plan'
}

/** Persist synchronously before navigating to the quote, preserving its status and history. */
export function saveSizingPaymentMode(payment: PaymentMode) {
  const draft = systemPaymentSelection(readDraft(), payment)
  browserStorage.set(key, draft)
}
