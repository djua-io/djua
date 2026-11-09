export const plans = [{months:12,monthly:260,total:3120},{months:24,monthly:145,total:3480},{months:36,monthly:108,total:3888}]

/** System duration for monthly payments selected during sizing. */
export const defaultPaymentDurationMonths = 24
export type PaymentMode = 'cash' | 'plan'
export type QuotePaymentSelection = { payment: PaymentMode; plan: number }

/** A previous user-selected duration must not override the system policy in this step. */
export function systemPaymentSelection<T extends QuotePaymentSelection>(quote: T, payment: PaymentMode): T {
  return { ...quote, payment, plan: defaultPaymentDurationMonths }
}
