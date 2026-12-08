import { sizingDraftStorage } from '../../access/workspace'
import type { SizingSiteAddress } from '../../../domain/sizing-site-address'
import type { SizingCustomerContext } from '../../../domain/sizing-customer'
import type { SizingFlow } from '../sizing-flow'

export const panelLocations = { roof: 'Toiture', ground: 'Au sol' }
export const roofTypes = { metal: 'Tôle', concrete: 'Dalle béton', tiles: 'Tuiles', other: 'Autre' }

export type SitePhoto = { id: string; name: string; src: string }
export type SizingSiteDraft = {
  address: SizingSiteAddress
  panelLocation: keyof typeof panelLocations | ''
  roofType: keyof typeof roofTypes | ''
  availableArea: string
  electricalDistance: string
  shading: 'yes' | 'no' | ''
  existingEquipment: 'yes' | 'no' | ''
  accessNotes: string
  photos: SitePhoto[]
}

const emptySite: SizingSiteDraft = {
  address: { city: 'Kinshasa', commune: '', neighborhood: '', street: '', number: '' },
  panelLocation: '', roofType: '', availableArea: '', electricalDistance: '',
  shading: '', existingEquipment: '', accessNotes: '', photos: [],
}

const storageKey = (flow: SizingFlow) => `djua-sizing-site-v1:${flow}`

export function readSizingSite(flow: SizingFlow) {
  const site = sizingDraftStorage.get<Partial<SizingSiteDraft>>(storageKey(flow), {})
  if (site.address) return { ...emptySite, ...site, address: site.address }
  const previous = sizingDraftStorage.get<SizingCustomerContext | null>('djua-sizing-customer-context-v1', null)
  const legacy = previous?.siteAddress ? null : previous
  const address = { ...emptySite.address, commune: legacy?.commune ?? '', neighborhood: legacy?.neighborhood ?? '' }
  return { ...emptySite, ...site, address }
}

export function saveSizingSite(flow: SizingFlow, site: SizingSiteDraft) {
  sizingDraftStorage.set(storageKey(flow), site)
}
