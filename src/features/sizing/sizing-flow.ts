export type SizingFlow = 'direct' | 'building'

export function readSizingFlow(search: string): SizingFlow {
  return new URLSearchParams(search).get('flow') === 'building' ? 'building' : 'direct'
}

export const sizingSiteRoute = '/dimensionnements/nouveau/site'
export const legacySizingElectricityRoute = '/dimensionnements/nouveau/electricite'
export const sizingCustomerRoute = '/dimensionnements/nouveau/coordonnees'

export function sizingSitePath(flow: SizingFlow) {
  return `${sizingSiteRoute}?flow=${flow}`
}

export function sizingCustomerPath(flow: SizingFlow) {
  return `${sizingCustomerRoute}?flow=${flow}`
}

export function sizingRecommendationPath(flow: SizingFlow, id = 'nouveau') {
  return `/dimensionnements/${id}/recommandation${flow === 'building' ? '?flow=building' : ''}`
}

export function sizingPaymentPath(flow: SizingFlow, id = 'nouveau') {
  return `/dimensionnements/${id}/paiement${flow === 'building' ? '?flow=building' : ''}`
}

export function sizingNeedsPath(flow: SizingFlow) {
  return flow === 'building' ? '/dimensionnements/nouveau/immeuble' : '/dimensionnements/nouveau/appareils'
}
