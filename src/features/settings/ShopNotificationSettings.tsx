import { useEffect, useState } from 'react'
import { CircleCheck, Save, Store } from 'lucide-react'
import type { IdentityShop } from '../../domain/identity-access'
import type { NotificationRule } from '../../domain/settings-catalog'
import { Button, Select, TableEmptyState } from '../../shared/ui'
import { NotificationsSettings } from './NotificationsSettings'
import { readNotificationRules, saveShopNotificationRules } from './notification-rules-repository'
import { SettingsPanel } from './SettingsPanels'
import { useWorkspaceSettings } from './use-settings'

type Draft = { original: NotificationRule[]; rules: NotificationRule[] }

export function ShopNotificationSettings({ shops }: { shops: IdentityShop[] }) {
  const { notifications } = useWorkspaceSettings()
  const [selectedId, setSelectedId] = useState('')
  const [drafts, setDrafts] = useState<Partial<Record<string, Draft>>>({})
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const shop = shops.find(item => item.id === selectedId) ?? shops[0]
  const draft = shop && drafts[shop.id]
  const anyDirty = shops.some(item => drafts[item.id])

  useEffect(() => {
    if (!anyDirty) return
    const guard = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [anyDirty])

  const heading = <div className="configurationSectionHeading">
    <div><h2>Notifications</h2><p>{shops.length === 1 ? `Règles de notification · ${shop.name}` : 'Gérez les règles de notification de vos shops.'}</p></div>
    {shop && <Button type="submit" form="shop-notification-form" disabled={!draft}><Save size={17} />Enregistrer</Button>}
  </div>
  if (!shop) return <>{heading}<TableEmptyState icon={Store} title="Aucun shop actif rattaché" description="Votre administrateur d’organisation peut vous attribuer un shop." /></>

  const original = draft?.original ?? readNotificationRules(notifications.rules)(shop.id)
  const clearMessages = () => { setFeedback(''); setError('') }
  const update = (rules: NotificationRule[]) => {
    clearMessages()
    setDrafts(current => ({ ...current, [shop.id]: JSON.stringify(original) === JSON.stringify(rules) ? undefined : { original, rules } }))
  }
  const save = () => {
    if (!draft) return
    clearMessages()
    try {
      saveShopNotificationRules(shop.id, draft.rules, draft.original)
      setDrafts(current => ({ ...current, [shop.id]: undefined }))
      setFeedback('Règles de notification enregistrées.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.') }
  }

  return <>{heading}
    <form id="shop-notification-form" onSubmit={event => { event.preventDefault(); save() }}>
      {feedback && <p role="status" className="configurationFeedback"><CircleCheck size={18} />{feedback}</p>}
      {error && <p role="alert" className="configurationError">{error}</p>}
      {draft && <p className="configurationUnsaved">Modifications non enregistrées</p>}
      {shops.length > 1 && <SettingsPanel title="Shop à modifier" icon={Store}>
        <label>Shop<Select value={shop.id} onChange={event => { setSelectedId(event.target.value); clearMessages() }}>
          {shops.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </Select></label>
      </SettingsPanel>}
      <NotificationsSettings notifications={notifications} rules={draft?.rules ?? original} onRulesChange={update} />
      {draft && <div className="configurationSaveBar">
        <p>Appliquez vos changements après vérification.</p>
        <Button secondary onClick={() => { setDrafts(current => ({ ...current, [shop.id]: undefined })); clearMessages() }}>Annuler les modifications</Button>
        <Button type="submit"><Save size={16} />Enregistrer</Button>
      </div>}
    </form>
  </>
}
