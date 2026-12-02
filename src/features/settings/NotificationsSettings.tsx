import { useState } from 'react'
import { Bell, Radio } from 'lucide-react'
import type { WorkspaceSettings } from '../../domain/settings'
import { memberRoles, type NotificationRule } from '../../domain/settings-catalog'
import { ClockTimeField, FilterTabs, TimeSlotEditor, WeekdayPicker, type FilterTab } from '../../shared/ui'
import { SettingsPanel, SettingsToggle, type SettingsUpdate } from './SettingsPanels'

const groups: FilterTab<NotificationRule['group']>[] = [
  { value: 'monitoring', label: 'Monitoring' }, { value: 'quotes', label: 'Suivi commercial' },
  { value: 'commissioning', label: 'Mise en service' }, { value: 'interventions', label: 'Interventions' },
]
const channels = { app: 'Application', email: 'E-mail', sms: 'SMS', whatsapp: 'WhatsApp' } as const
const channelIds = Object.keys(channels) as (keyof typeof channels)[]
const recipients = Object.entries(memberRoles).filter(([id]) => id !== 'reader')
const setMembership = (values: string[], id: string, checked: boolean) => checked ? [...values, id] : values.filter(value => value !== id)

export function NotificationsSettings({ notifications, rules, onRulesChange, update }: {
  notifications: WorkspaceSettings['notifications']
  rules: NotificationRule[]
  onRulesChange: (rules: NotificationRule[]) => void
  update?: SettingsUpdate
}) {
  const [group, setGroup] = useState<NotificationRule['group']>('monitoring')
  const patchRule = (id: string, patch: Partial<NotificationRule>) => onRulesChange(rules.map(rule => rule.id === id ? { ...rule, ...patch } : rule))
  return <>
    <SettingsPanel title="Canaux disponibles" icon={Radio} description="Les notifications dans l’application fonctionnent localement. L’envoi e-mail, SMS et WhatsApp requiert un service serveur.">
      <fieldset disabled={!update} className="configurationFields">
        {channelIds.map(id => <SettingsToggle key={id} label={id === 'app' ? 'Dans l’application' : channels[id]} checked={notifications[id]}
          onChange={value => update?.('notifications.' + id, value)} help={id === 'app' ? 'Centre de notifications local' : 'Préférence enregistrée · envoi non connecté'} />)}
      </fieldset>
    </SettingsPanel>
    <SettingsPanel title="Règles de notification" icon={Bell}>
      <FilterTabs label="Famille des notifications" value={group} onChange={setGroup} options={groups} />
      {rules.filter(rule => rule.group === group).map(rule => <article className="configurationNotificationRule" key={rule.id}>
        <SettingsToggle label={rule.label} checked={rule.enabled} onChange={enabled => patchRule(rule.id, { enabled })} />
        <div className="configurationRuleOptions">
          <fieldset><legend>Destinataires</legend>{recipients.map(([id, label]) => <label key={id}>
            <input type="checkbox" checked={rule.roles.includes(id)} onChange={event => patchRule(rule.id, { roles: setMembership(rule.roles, id, event.target.checked) })} />{label}
          </label>)}</fieldset>
          <fieldset><legend>Canaux</legend>{channelIds.map(id => <label key={id}>
            <input type="checkbox" checked={rule.channels.includes(id)} onChange={event => patchRule(rule.id, { channels: setMembership(rule.channels, id, event.target.checked) })} />{channels[id]}
          </label>)}</fieldset>
        </div>
      </article>)}
    </SettingsPanel>
    <SettingsPanel title="Résumés et périodes de silence" icon={Bell}>
      <fieldset disabled={!update} className="configurationSchedule">
        <SettingsToggle label="Résumé quotidien" checked={notifications.dailyDigest} onChange={value => update?.('notifications.dailyDigest', value)} help="Regroupement dans le centre local sans envoi automatique par e-mail." />
        <label>Heure du résumé<ClockTimeField label="Heure du résumé" value={notifications.dailyTime} onChange={value => update?.('notifications.dailyTime', value)} /></label>
        <SettingsToggle label="Résumé hebdomadaire" checked={notifications.weeklyDigest} onChange={value => update?.('notifications.weeklyDigest', value)} />
        <b>Jour du résumé</b>
        <WeekdayPicker label="Jour du résumé" selected={[notifications.weeklyDay]} single onChange={([day]) => update?.('notifications.weeklyDay', day)} />
        <SettingsToggle label="Mode silencieux" checked={notifications.quiet} onChange={value => update?.('notifications.quiet', value)} />
        <b>Période de silence</b>
        <TimeSlotEditor slots={[{ from: notifications.quietStart, to: notifications.quietEnd }]} labels={{ from: 'Début du silence', to: 'Fin du silence' }}
          onChange={([slot]) => update?.('notifications', { ...notifications, quietStart: slot.from, quietEnd: slot.to })} />
        <SettingsToggle label="Toujours signaler les alertes critiques" checked={notifications.criticalBypass} onChange={value => update?.('notifications.criticalBypass', value)} />
      </fieldset>
    </SettingsPanel>
  </>
}
