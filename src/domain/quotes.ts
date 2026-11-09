export type QuoteStatus = 'Brouillon' | 'Finalisé' | 'Partagé' | 'Accepté' | 'Refusé' | 'Expiré'

export type QuoteLineItem = {
  kind: 'panels' | 'battery' | 'inverter' | 'installation' | 'cables' | 'mounting'
  name: string
  details?: string
  description: string
  quantity: number
  unitPrice: number
}

export type QuoteDirectoryEntry = {
  id: string
  date: string
  validUntil?: string
  client: string
  salesRepresentative?: string
  type: string
  city: string
  address: string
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
}
