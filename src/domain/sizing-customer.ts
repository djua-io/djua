import type { SizingSiteAddress } from './sizing-site-address'

export type SizingCustomerContext = {
  firstName: string
  lastName: string
  postName?: string
  phone: string
  email?: string
  commune?: string
  neighborhood?: string
  siteAddress?: SizingSiteAddress
  address: string
  budget?: { amount: number; frequency: 'monthly' | 'total' }
  location?: { lat: number; lng: number }
  locationLabel: string
}

export function sizingCustomerName(customer: Pick<SizingCustomerContext, 'firstName' | 'lastName' | 'postName'>) {
  return [customer.firstName, customer.lastName, customer.postName].filter(value => value?.trim()).join(' ')
}

export function sizingCustomerError(customer: Pick<SizingCustomerContext, 'firstName' | 'lastName' | 'phone' | 'email' | 'commune' | 'neighborhood'>): string | undefined {
  if (!customer.lastName.trim() || !customer.firstName.trim()) return 'Renseignez le nom et le prénom du client.'
  if (!customer.phone.trim() && !customer.email?.trim()) return 'Renseignez un numéro de téléphone ou une adresse e-mail.'
  if (customer.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) return 'Renseignez une adresse e-mail valide.'
  if (!customer.commune || !customer.neighborhood?.trim()) return 'Renseignez la commune et le quartier.'
}
