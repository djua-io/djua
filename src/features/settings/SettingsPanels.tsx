import { useState, type ReactNode } from 'react'
import { Bell, FileText, Info, Radio, Upload, type LucideIcon } from 'lucide-react'
import type { WorkspaceSettings } from '../../domain/settings'
import { memberRoles } from '../../domain/settings-catalog'
import { Button, Card, ClockTimeField, Input, Select, FilterTabs, TimeSlotEditor, WeekdayPicker } from '../../shared/ui'
import type { SettingField, SettingPanel } from './settings-schema'
export type SettingsUpdate = (path: string, value: unknown) => void
export const getSetting = (value: unknown, path: string): unknown => path.split('.').reduce((v, key) => v && typeof v === 'object' ? (v as Record<string, unknown>)[key] : undefined, value)
export function setSetting<T>(value: T, path: string, next: unknown): T {
 const copy = structuredClone(value), keys = path.split('.'); let target = copy as Record<string, unknown>
 keys.slice(0, -1).forEach(key => { target = target[key] as Record<string, unknown> }); target[keys[keys.length - 1]] = next
 return copy
}
export function SettingsPanel({ title, icon: Icon = FileText, description, children }: { title: string; icon?: LucideIcon; description?: string; children: ReactNode }) {
 return <Card className="configurationCard"><header className="configurationCardHeading"><Icon size={22} /><div><h3>{title}</h3>{description && <p>{description}</p>}</div></header>{children}</Card>
}
export function SettingsNotice({ children }: { children: ReactNode }) { return <div className="configurationNotice"><Info size={18} /><p>{children}</p></div> }
export function SettingsToggle({ label, checked, onChange, help, disabled }: { label: string; checked: boolean; onChange: (value: boolean) => void; help?: string; disabled?: boolean }) {
 return <label className="configurationSwitch"><span><b>{label}</b>{help && <small>{help}</small>}</span><input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} /></label>
}
export function ImageSetting({ label, value, onChange, onError }: { label: string; value: string; onChange: (value: string) => void; onError: (error: string) => void }) {
 return <div className="configurationImage"><b>{label}</b>{value && <img src={value} alt={label} />}<label><Upload size={17} />Choisir une image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) { onError('Choisissez un PNG, JPEG ou WebP de 2 Mo maximum.'); return } const reader = new FileReader(); reader.onload = () => { const image = new Image(); image.onload = () => onChange(String(reader.result)); image.onerror = () => onError('Cette image ne peut pas être lue.'); image.src = String(reader.result) }; reader.onerror = () => onError('Lecture du fichier impossible.'); reader.readAsDataURL(file); e.target.value = '' }} /></label><small>PNG, JPEG ou WebP · 2 Mo maximum</small>{value && <Button secondary onClick={() => onChange('')}>Retirer l’image</Button>}</div>
}
export function SettingsFields({ panel, settings, update, onError, children }: { panel: SettingPanel; settings: unknown; update: SettingsUpdate; onError: (error: string) => void; children?: ReactNode }) {
 return <SettingsPanel {...panel}><div className="configurationFields">{panel.fields.map(field => {
 const value = getSetting(settings, field.path)
 if (field.readOnly) return <label key={field.path} className={field.type === 'textarea' ? 'configurationFull' : undefined}>{field.label}
  {field.type === 'textarea' ? <textarea rows={3} readOnly value={String(value || '')} placeholder="Non renseignée" /> : <Input readOnly value={String(value || '')} placeholder="Non renseigné" />}
 </label>
 if (field.type === 'toggle') return <SettingsToggle key={field.path} label={field.label} checked={!!value} onChange={v => update(field.path, v)} help={field.help} />
 if (field.type === 'image') return <ImageSetting key={field.path} label={field.label} value={String(value || '')} onChange={v => update(field.path, v)} onError={onError} />
 return <label key={field.path} className={field.type === 'textarea' ? 'configurationFull' : undefined}>{field.label}{field.type === 'select' ? <Select value={String(value)} onChange={e => update(field.path, e.target.value)}>{field.options?.map(option => { const [id, label] = Array.isArray(option) ? option : [option, option]; return <option key={id} value={id}>{label}</option> })}</Select> : field.type === 'textarea' ? <textarea rows={3} maxLength={4000} value={String(value)} onChange={e => update(field.path, e.target.value)} /> : <Input type={field.type === 'number' ? 'number' : 'text'} min={field.min} max={field.max} step="any" value={String(value)} onChange={e => update(field.path, field.type === 'number' ? Number(e.target.value) : e.target.value)} />}{field.help && <small>{field.help}</small>}</label>
 })}{children}</div></SettingsPanel>
}
export function NotificationsSettings({ settings, update }: { settings: WorkspaceSettings; update: SettingsUpdate }) {
 const [group, setGroup] = useState('monitoring'), n = settings.notifications
 const patchRule = (id: string, patch: object) => update('notifications.rules', n.rules.map(rule => rule.id === id ? { ...rule, ...patch } : rule))
 return <><SettingsPanel title="Canaux disponibles" icon={Radio} description="Les notifications dans l’application fonctionnent localement. L’envoi e-mail, SMS et WhatsApp requiert un service serveur."><div className="configurationFields">{(['app', 'email', 'sms', 'whatsapp'] as const).map(key => <SettingsToggle key={key} label={{ app: 'Dans l’application', email: 'E-mail', sms: 'SMS', whatsapp: 'WhatsApp' }[key]} checked={n[key]} onChange={v => update('notifications.' + key, v)} help={key === 'app' ? 'Centre de notifications local' : 'Préférence enregistrée · envoi non connecté'} />)}</div></SettingsPanel>
 <SettingsPanel title="Règles de notification" icon={Bell}><FilterTabs label="Famille des notifications" value={group} onChange={setGroup} options={[['monitoring', 'Monitoring'], ['quotes', 'Suivi commercial'], ['commissioning', 'Mise en service'], ['interventions', 'Interventions']].map(([value, label]) => ({ value, label }))} />{n.rules.filter(rule => rule.group === group).map(rule => <article className="configurationNotificationRule" key={rule.id}><SettingsToggle label={rule.label} checked={rule.enabled} onChange={enabled => patchRule(rule.id, { enabled })} /><div className="configurationRuleOptions"><fieldset><legend>Destinataires</legend>{Object.entries(memberRoles).filter(([key]) => key !== 'reader').map(([id, label]) => <label key={id}><input type="checkbox" checked={rule.roles.includes(id)} onChange={e => patchRule(rule.id, { roles: e.target.checked ? [...rule.roles, id] : rule.roles.filter(r => r !== id) })} />{label}</label>)}</fieldset><fieldset><legend>Canaux</legend>{['app', 'email', 'sms', 'whatsapp'].map(id => <label key={id}><input type="checkbox" checked={rule.channels.includes(id)} onChange={e => patchRule(rule.id, { channels: e.target.checked ? [...rule.channels, id] : rule.channels.filter(r => r !== id) })} />{{ app: 'Application', email: 'E-mail', sms: 'SMS', whatsapp: 'WhatsApp' }[id]}</label>)}</fieldset></div></article>)}</SettingsPanel>
 <SettingsPanel title="Résumés et périodes de silence" icon={Bell}>
  <div className="configurationSchedule">
   <SettingsToggle label="Résumé quotidien" checked={n.dailyDigest} onChange={v => update('notifications.dailyDigest', v)} help="Regroupement dans le centre local ; aucun e-mail automatique." />
   <label>Heure du résumé<ClockTimeField label="Heure du résumé" value={n.dailyTime} onChange={v => update('notifications.dailyTime', v)} /></label>
   <SettingsToggle label="Résumé hebdomadaire" checked={n.weeklyDigest} onChange={v => update('notifications.weeklyDigest', v)} />
   <b>Jour du résumé</b>
   <WeekdayPicker label="Jour du résumé" selected={[n.weeklyDay]} single onChange={([day]) => update('notifications.weeklyDay', day)} />
   <SettingsToggle label="Mode silencieux" checked={n.quiet} onChange={v => update('notifications.quiet', v)} />
   <b>Période de silence</b>
   <TimeSlotEditor slots={[{ from: n.quietStart, to: n.quietEnd }]} labels={{ from: 'Début du silence', to: 'Fin du silence' }}
     onChange={([slot]) => update('notifications', { ...n, quietStart: slot.from, quietEnd: slot.to })} />
   <SettingsToggle label="Toujours signaler les alertes critiques" checked={n.criticalBypass} onChange={v => update('notifications.criticalBypass', v)} />
  </div>
 </SettingsPanel></>
}
export function MonitoringSimulator({ settings }: { settings: WorkspaceSettings }) {
 const [drop, setDrop] = useState(35), [rise, setRise] = useState(20), [silence, setSilence] = useState(2), [movement, setMovement] = useState(0)
 const m = settings.monitoring, alerts = [m.productionEnabled && drop >= m.productionDrop && 'Production anormale', m.consumptionEnabled && rise >= m.consumptionRise && 'Consommation anormale', m.communicationEnabled && silence >= m.silenceHours && 'Communication interrompue', m.movementEnabled && movement >= m.movementMeters && 'Déplacement détecté'].filter(Boolean)
 return <SettingsPanel title="Tester vos seuils" icon={Radio} description="Simulation sans création d’alerte ni modification d’installation. Les valeurs du formulaire sont utilisées immédiatement."><div className="configurationFields">{[['Baisse production (%)', drop, setDrop], ['Hausse consommation (%)', rise, setRise], ['Silence (h)', silence, setSilence], ['Déplacement (m)', movement, setMovement]].map(([label, value, setter]) => <label key={String(label)}>{String(label)}<Input type="number" min={0} value={Number(value)} onChange={e => (setter as (n: number) => void)(Number(e.target.value))} /></label>)}</div><SettingsNotice>{alerts.length ? alerts.join(' · ') : 'Aucun seuil dépassé.'}</SettingsNotice></SettingsPanel>
}
