import type { ReactNode } from 'react'
import { FileText, Info, Upload, type LucideIcon } from 'lucide-react'
import { Button, Card, Input, Select } from '../../shared/ui'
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
 if (field.type === 'toggle') return <SettingsToggle key={field.path} label={field.label} checked={!!value} onChange={v => update(field.path, v)} help={field.help} />
 if (field.type === 'image') return <ImageSetting key={field.path} label={field.label} value={String(value || '')} onChange={v => update(field.path, v)} onError={onError} />
 return <label key={field.path} className={field.type === 'textarea' ? 'configurationFull' : undefined}>{field.label}{field.type === 'select' ? <Select value={String(value)} onChange={e => update(field.path, e.target.value)}>{field.options?.map(option => { const [id, label] = Array.isArray(option) ? option : [option, option]; return <option key={id} value={id}>{label}</option> })}</Select> : field.type === 'textarea' ? <textarea rows={3} maxLength={4000} value={String(value)} onChange={e => update(field.path, e.target.value)} /> : <Input type={field.type === 'number' ? 'number' : 'text'} min={field.min} max={field.max} step="any" value={String(value)} onChange={e => update(field.path, field.type === 'number' ? Number(e.target.value) : e.target.value)} />}{field.help && <small>{field.help}</small>}</label>
 })}{children}</div></SettingsPanel>
}
