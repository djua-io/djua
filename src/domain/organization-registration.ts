export type OrganizationAddress = { city: string; avenue: string; district: string; streetNumber: string }
export type OrganizationRegistration = OrganizationAddress & {
  name: string; legalName: string; email: string; phone: string; country: string; taxId: string; registration: string; website?: string
}
export type RegisteredOrganizationProfile = Omit<OrganizationRegistration, keyof OrganizationAddress | 'name' | 'website'> & { address: OrganizationAddress; website: string }

export const organizationRegistrationFields = {
  name: { label: 'Nom de l’organisation', maxLength: 120 },
  legalName: { label: 'Dénomination sociale', maxLength: 160 },
  email: { label: 'E-mail principal', maxLength: 254 },
  phone: { label: 'Téléphone principal', maxLength: 32 },
  country: { label: 'Pays', maxLength: 100 },
  city: { label: 'Ville', maxLength: 120 },
  avenue: { label: 'Avenue', maxLength: 160 },
  district: { label: 'Quartier', maxLength: 120 },
  streetNumber: { label: 'Numéro', maxLength: 24 },
  taxId: { label: 'Identifiant fiscal', maxLength: 80 },
  registration: { label: 'Numéro RCCM', maxLength: 80 },
  website: { label: 'Site web', maxLength: 300 },
} satisfies Record<keyof OrganizationRegistration, { label: string; maxLength: number }>

const fieldKeys = Object.keys(organizationRegistrationFields) as (keyof OrganizationRegistration)[]

export const emptyOrganizationRegistration = (): OrganizationRegistration => ({
  name: '', legalName: '', email: '', phone: '', country: '', city: '', avenue: '', district: '', streetNumber: '', taxId: '', registration: '', website: '',
})

function organizationWebsite(value = ''): URL | undefined {
  if (!value) return undefined
  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`)
    if ((url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.') && !url.username && !url.password) return url
  } catch { return undefined }
}

export function organizationRegistrationError(draft: OrganizationRegistration): string | undefined {
  for (const key of fieldKeys) {
    const { label, maxLength } = organizationRegistrationFields[key]
    const value = draft[key]?.trim() ?? ''
    if (key !== 'website' && !value) return `Renseignez le champ « ${label} ».`
    if (value.length > maxLength) return `Le champ « ${label} » est limité à ${maxLength} caractères.`
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) return 'Vérifiez l’adresse e-mail principale.'
  if (!/^(?:\+|00)?[1-9]\d{7,14}$|^0\d{8,10}$/.test(draft.phone.trim().replace(/[\s().-]/g, ''))) return 'Vérifiez le numéro de téléphone principal.'
  if (draft.website?.trim() && !organizationWebsite(draft.website.trim())) return 'Renseignez une adresse de site web valide, par exemple https://exemple.cd.'
}

export function registeredOrganization(draft: OrganizationRegistration): { name: string; profile: RegisteredOrganizationProfile } {
  const error = organizationRegistrationError(draft)
  if (error) throw new Error(error)
  return {
    name: draft.name.trim(),
    profile: {
      legalName: draft.legalName.trim(), email: draft.email.trim().toLowerCase(), phone: draft.phone.trim(), country: draft.country.trim(),
      address: { city: draft.city.trim(), avenue: draft.avenue.trim(), district: draft.district.trim(), streetNumber: draft.streetNumber.trim() },
      taxId: draft.taxId.trim(), registration: draft.registration.trim(), website: organizationWebsite(draft.website?.trim())?.href ?? '',
    },
  }
}

export function formatOrganizationAddress(address: OrganizationAddress, country: string) {
  return `${address.avenue}, n° ${address.streetNumber}, ${address.district}, ${address.city}, ${country}`
}
