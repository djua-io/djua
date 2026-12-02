import { notificationRulesError } from '../../domain/settings'
import type { NotificationRule } from '../../domain/settings-catalog'
import { workspaceShopId } from '../../domain/workspace-access'
import { workspaceActor, workspaceShops, workspaceStorage } from '../access/workspace'
import { readWorkspaceSettings, settingsChanged } from './settings-repository'

type RulePreferences = Pick<NotificationRule, 'enabled' | 'roles' | 'channels'>
const settingsKey = (shopId: string) => `djua-shop-notification-rules:${shopId}`
const preferences = ({ enabled, roles, channels }: RulePreferences): RulePreferences => ({ enabled, roles, channels })

export function readNotificationRules(fallback = readWorkspaceSettings().notifications.rules) {
  const policies = new Map<string, NotificationRule[]>()
  return (shopId?: string): NotificationRule[] => {
    const id = workspaceShopId(shopId)
    if (!id) return fallback
    const cached = policies.get(id)
    if (cached) return cached
    const overrides = workspaceStorage.get<Record<string, RulePreferences> | null>(settingsKey(id), null)
    const rules = overrides ? fallback.map(rule => {
      const override = overrides[rule.id]
      return override ? { ...rule, ...preferences(override) } : rule
    }) : fallback
    const resolved = overrides && notificationRulesError(rules) ? fallback : rules
    policies.set(id, resolved)
    return resolved
  }
}

export function saveShopNotificationRules(shopId: string, rules: NotificationRule[], original: NotificationRule[]) {
  const actor = workspaceActor()
  if (actor?.role !== 'shop-admin' || actor.status !== 'active' || actor.mustChangePassword || !workspaceShops(actor).some(shop => shop.id === shopId)) {
    throw new Error('Seul un administrateur de shop peut modifier les règles de notification de ses shops actifs.')
  }
  const fallback = readWorkspaceSettings().notifications.rules
  if (JSON.stringify(readNotificationRules(fallback)(shopId)) !== JSON.stringify(original)) {
    throw new Error('Les règles ont changé dans un autre onglet. Annulez vos modifications pour charger la dernière version.')
  }
  const issue = notificationRulesError(rules)
  if (issue) throw new Error(issue)
  const organizationRules = new Map(fallback.map(rule => [rule.id, preferences(rule)]))
  const overrides = rules.map(rule => [rule.id, preferences(rule)] as const)
    .filter(([id, rule]) => JSON.stringify(rule) !== JSON.stringify(organizationRules.get(id)))
  workspaceStorage.set(settingsKey(shopId), Object.fromEntries(overrides))
  window.dispatchEvent(new Event(settingsChanged))
}
