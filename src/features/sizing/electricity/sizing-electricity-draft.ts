import type { SizingElectricity } from '../../../domain/sizing-electricity'
import { sizingDraftStorage } from '../../access/workspace'
import type { SizingFlow } from '../sizing-flow'

const key = (flow: SizingFlow) => `djua-sizing-electricity-v1:${flow}`

export function readSizingElectricity(flow: SizingFlow): SizingElectricity {
  const { connected, connection } = sizingDraftStorage.get<SizingElectricity>(key(flow), { connected: '', connection: '' })
  return { connected, connection: connected === 'yes' ? connection : '' }
}

export const saveSizingElectricity = (flow: SizingFlow, electricity: SizingElectricity) => sizingDraftStorage.set(key(flow), electricity)
