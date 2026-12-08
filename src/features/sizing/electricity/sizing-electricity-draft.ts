import type { SizingElectricity } from '../../../domain/sizing-electricity'
import { sizingDraftStorage } from '../../access/workspace'
import type { SizingFlow } from '../sizing-flow'

export const emptySizingElectricity: SizingElectricity = {
  connected: '', provider: '', otherProvider: '', connection: '', dailyHours: '', monthlyBill: '', monthlyUse: '', outages: '',
}

const key = (flow: SizingFlow) => `djua-sizing-electricity-v1:${flow}`

export const readSizingElectricity = (flow: SizingFlow) => sizingDraftStorage.get(key(flow), emptySizingElectricity)
export const saveSizingElectricity = (flow: SizingFlow, electricity: SizingElectricity) => sizingDraftStorage.set(key(flow), electricity)
