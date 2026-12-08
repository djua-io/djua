import { sizingDraftStorage } from '../../access/workspace'
import type { SizingFlow } from '../sizing-flow'

export const panelLocations = { roof: 'Toiture', ground: 'Au sol' }
export const roofTypes = { metal: 'Tôle', concrete: 'Dalle béton', tiles: 'Tuiles', other: 'Autre' }

export type SitePhoto = { id: string; name: string; src: string }
export type SizingSiteDraft = {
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
  panelLocation: '', roofType: '', availableArea: '', electricalDistance: '',
  shading: '', existingEquipment: '', accessNotes: '', photos: [],
}

const storageKey = (flow: SizingFlow) => `djua-sizing-site-v1:${flow}`

export function readSizingSite(flow: SizingFlow) {
  return sizingDraftStorage.get<SizingSiteDraft>(storageKey(flow), emptySite)
}

export function saveSizingSite(flow: SizingFlow, site: SizingSiteDraft) {
  sizingDraftStorage.set(storageKey(flow), site)
}
