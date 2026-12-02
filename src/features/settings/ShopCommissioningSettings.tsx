import { useEffect, useState } from 'react'
import { CircleCheck, ClipboardCheck, Save, Store } from 'lucide-react'
import type { IdentityShop } from '../../domain/identity-access'
import type { CommissioningSettings } from '../../domain/settings'
import { formatTimeSlot, normaliseClockTime, readTimeSlot } from '../../shared/lib/clock-times'
import { Button, Input, Select, TableEmptyState, TimeSlotEditor, WeekdayPicker } from '../../shared/ui'
import { readCommissioningSettings, saveShopCommissioningSettings } from './commissioning-settings-repository'
import { SettingsNotice, SettingsPanel, SettingsToggle } from './SettingsPanels'

type Draft = { original: CommissioningSettings; value: CommissioningSettings }

export function ShopCommissioningSettings({ title, description, shops }: { title: string; description: string; shops: IdentityShop[] }) {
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
    <div><h2>{title}</h2><p>{description}</p></div>
    {shop && <Button type="submit" form="shop-commissioning-form" disabled={!draft}><Save size={17} />Enregistrer</Button>}
  </div>
  if (!shop) return <>{heading}<TableEmptyState icon={Store} title="Aucun shop actif rattaché" description="Votre administrateur d’organisation peut vous attribuer un shop." /></>

  const value = draft?.value ?? readCommissioningSettings()(shop.id)
  const clearMessages = () => { setFeedback(''); setError('') }
  const update = (patch: Partial<CommissioningSettings>) => {
    clearMessages()
    const original = draft?.original ?? value
    const next = { ...value, ...patch }
    setDrafts(current => ({ ...current, [shop.id]: JSON.stringify(original) === JSON.stringify(next) ? undefined : { original, value: next } }))
  }
  const reset = () => setDrafts(current => ({ ...current, [shop.id]: undefined }))
  const save = () => {
    if (!draft) return
    clearMessages()
    try {
      const slots = draft.value.slots.map(slot => {
        const { from, to } = readTimeSlot(slot)
        return formatTimeSlot({ from: normaliseClockTime(from), to: normaliseClockTime(to) })
      })
      saveShopCommissioningSettings(shop.id, { ...draft.value, slots }, draft.original)
      reset()
      setFeedback('Réglages de mise en service enregistrés.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.') }
  }

  return <>{heading}
    <form id="shop-commissioning-form" onSubmit={event => { event.preventDefault(); save() }}>
      {feedback && <p role="status" className="configurationFeedback"><CircleCheck size={18} />{feedback}</p>}
      {error && <p role="alert" className="configurationError">{error}</p>}
      {draft && <p className="configurationUnsaved">Modifications non enregistrées</p>}
      {shops.length > 1 && <SettingsPanel title="Shop à modifier" icon={Store}>
        <label>Shop<Select value={shop.id} onChange={event => { setSelectedId(event.target.value); clearMessages() }}>
          {shops.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </Select></label>
      </SettingsPanel>}
      <SettingsPanel title="Création et planification" icon={ClipboardCheck}>
        <div className="configurationFields">
          <SettingsToggle label="Prévoir un boîtier IoT par défaut" checked={value.defaultHasBox} onChange={defaultHasBox => update({ defaultHasBox })} />
          <label>Tolérance avant retard (jours)<Input type="number" min={0} max={30} step="any" value={value.graceDays} onChange={event => update({ graceDays: Number(event.target.value) })} /></label>
        </div>
      </SettingsPanel>
      <SettingsPanel title="Jours et créneaux de rendez-vous" icon={ClipboardCheck} description="Les rendez-vous existants conservent le créneau déjà enregistré.">
        <div className="configurationSchedule">
          <b>Jours de rendez-vous</b>
          <WeekdayPicker label="Jours de rendez-vous" selected={value.workingDays} onChange={workingDays => update({ workingDays })} />
          <b>Créneaux de rendez-vous</b>
          <TimeSlotEditor slots={value.slots.map(readTimeSlot)} newSlot={{ from: '', to: '' }} onChange={slots => update({ slots: slots.map(formatTimeSlot) })} />
        </div>
        <SettingsNotice>Un dossier peut provenir d’un devis accepté ou d’un abonnement à un kit. La fin nécessite une confirmation explicite.</SettingsNotice>
      </SettingsPanel>
      {draft && <div className="configurationSaveBar"><p>Appliquez vos changements après vérification.</p>
        <Button secondary onClick={() => { reset(); clearMessages(); setFeedback('Modifications annulées.') }}>Annuler les modifications</Button>
        <Button type="submit"><Save size={16} />Enregistrer</Button>
      </div>}
    </form>
  </>
}
