import type { CommissioningAddressDetails } from './commissioning-address'

export type SizingSiteAddress = CommissioningAddressDetails & { city: string }

export function formatSizingSiteAddress(address: SizingSiteAddress) {
  const street = [address.street.trim(), address.number.trim()].filter(Boolean).join(' ')
  return [street, address.neighborhood.trim(), address.commune.trim(), address.city.trim()].filter(Boolean).join(', ')
}

export function hasSizingSiteAddress(address: SizingSiteAddress) {
  return Boolean(address.city.trim() && address.commune.trim() && address.neighborhood.trim())
}
