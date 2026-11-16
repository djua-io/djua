import { documentNumber } from '../../domain/settings'
import { browserStorage } from '../../shared/lib/browser-storage'
import { readWorkspaceSettings } from './settings-repository'
/** Reserve a number separately from workflow records. Failed writes may leave gaps, never reuse an issued number. */
export function nextDocumentReference(kind: 'quote' | 'order' | 'commissioning' | 'intervention', existing: string[], date = new Date().toISOString().slice(0,10), shopId = 'shop-gombe') {
 const settings = readWorkspaceSettings(), policy = settings.numbering
 const period = policy.reset === 'year' ? date.slice(0,4) : policy.reset === 'month' ? date.slice(0,7) : 'all'
 const key = ['djua-document-sequence-v1',kind,period,policy[`${kind}Prefix`]].join(':')
 let sequence = Math.max(policy[`${kind}Next`], browserStorage.get<number>(key,0))
 const shop = settings.directory.shops.find(s => s.id === shopId)
 let reference = documentNumber(settings,kind,sequence,date,shop?.code)
 while (existing.includes(reference)) { sequence++; reference = documentNumber(settings,kind,sequence,date,shop?.code) }
 browserStorage.set(key,sequence+1)
 return reference
}
