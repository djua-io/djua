export type QuoteStatus = 'Brouillon' | 'Finalisé' | 'Partagé' | 'Accepté' | 'Refusé' | 'Expiré'

export const canCreateQuotes = (role: import('./identity-access').IdentityRole) =>
  role === 'admin' || role === 'shop-admin' || role === 'sales' || role === 'technician'

export const preliminarySizingText = 'Dimensionnement estimatif. La validation du site, du matériel et du raccordement reste à faire.'

export type QuoteLineItem = {
  kind: 'panels' | 'battery' | 'inverter' | 'installation' | 'cables' | 'mounting'
  name: string
  details?: string
  description: string
  quantity: number
  unitPrice: number
  catalogueProduct?: string
}

export type QuoteDirectoryEntry = {
  id: string
  date: string
  validUntil?: string
  client: string
  salesRepresentative?: string
  createdByTechnician?: true
  type: string
  city: string
  address: string
  siteAddress?: import('./sizing-site-address').SizingSiteAddress
  phone: string
  email: string
  amount: number
  payment: string
  monthly: string
  status: QuoteStatus
  action: string
  actionCopy: string
  tone: string
  items?: QuoteLineItem[]
  source?: 'demo'
  system?: string
  preliminarySizing?: true
  technical?: import('./sizing-technical').SizingTechnical
  technicalReview?: {
    state: 'pending' | 'changes' | 'approved'
    author?: string
    authorId?: string
    at?: string
    notes?: string
    checks?: import('./sizing-technical').TechnicalReviewInput
  }
  revisions?: { at: string; items: QuoteLineItem[]; amount: number }[]
  createdAt?: string
  updatedAt?: string
  expiresAt?: string
  archived?: boolean
  shopId?: string
  salesRepresentativeId?: string
  policy?: Pick<import('./settings').WorkspaceSettings, 'documents' | 'quotes' | 'organization'> & { templateName: string; templateVersion: number; templateFields: string[]; deposit: number; monthlyAmount: number; cashTotal: number; monthlyBudget: number }
}

export function quoteAmountInUsd({ amount, policy }: Pick<QuoteDirectoryEntry, 'amount' | 'policy'>) {
  return amount / (policy?.documents.exchangeRate || 1)
}
