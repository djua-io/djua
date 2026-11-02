export type QuoteStatus = 'Brouillon' | 'Finalisé' | 'Partagé' | 'Accepté' | 'Refusé' | 'Expiré'

export type QuoteDirectoryEntry = {
  id: string
  date: string
  client: string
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
}
