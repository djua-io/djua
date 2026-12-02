import { commissioningSettingsError, type CommissioningSettings } from '../../domain/settings'
import { workspaceShopId } from '../../domain/workspace-access'
import { workspaceActor, workspaceShops, workspaceStorage } from '../access/workspace'
import { readWorkspaceSettings, settingsChanged } from './settings-repository'

const settingsKey = (shopId: string) => `djua-commissioning-settings:${shopId}`

export function readCommissioningSettings(fallback = readWorkspaceSettings().commissioning) {
  const policies = new Map<string, CommissioningSettings>()
  return (shopId?: string): CommissioningSettings => {
    const id = workspaceShopId(shopId)
    if (!id) return fallback
    const cached = policies.get(id)
    if (cached) return cached
    const saved = workspaceStorage.get<CommissioningSettings | undefined>(settingsKey(id), undefined)
    const resolved = !saved || commissioningSettingsError(saved) ? fallback : saved
    policies.set(id, resolved)
    return resolved
  }
}

export function saveShopCommissioningSettings(shopId: string, draft: CommissioningSettings, original: CommissioningSettings) {
  const actor = workspaceActor()
  if (actor?.role !== 'shop-admin' || actor.status !== 'active' || actor.mustChangePassword || !workspaceShops(actor).some(shop => shop.id === shopId)) {
    throw new Error('Seul un administrateur de shop peut modifier les réglages de mise en service de ses shops actifs.')
  }
  if (JSON.stringify(readCommissioningSettings()(shopId)) !== JSON.stringify(original)) {
    throw new Error('Les réglages ont changé dans un autre onglet. Annulez vos modifications pour charger la dernière version.')
  }
  const issue = commissioningSettingsError(draft)
  if (issue) throw new Error(issue)
  workspaceStorage.set(settingsKey(shopId), draft)
  window.dispatchEvent(new Event(settingsChanged))
}
