import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CircleCheck, Clock3, Phone, Save, Store } from 'lucide-react'
import { shopProfile, type IdentityShop, type ShopProfile } from '../../domain/identity-access'
import { formatShopHours, readShopHours, shopHoursError, type ShopHoursGroup } from '../../domain/shop-hours'
import { Button, Input, Select, TableEmptyState } from '../../shared/ui'
import { ShopLocationFields, updateShopProfile } from '../access'
import { ShopHoursSettings } from './ShopHoursSettings'
import { SettingsPanel } from './SettingsPanels'

type Draft = { original: ShopProfile; value: ShopProfile; hours?: ShopHoursGroup[] }
const changed = (draft: Draft) => draft.hours !== undefined || JSON.stringify(draft.value) !== JSON.stringify(draft.original)

export function ShopProfileSettings({ title, description, shops }: { title: string; description: string; shops: IdentityShop[] }) {
 const [selectedId, setSelectedId] = useState('')
 const [drafts, setDrafts] = useState<Partial<Record<string, Draft>>>({})
 const [feedback, setFeedback] = useState(''), [error, setError] = useState('')
 const shop = shops.find(item => item.id === selectedId) ?? shops[0]
 const draft = shop && drafts[shop.id]
 const dirty = Boolean(draft && changed(draft))
 const anyDirty = shops.some(item => {
  const pending = drafts[item.id]
  return pending && changed(pending)
 })

 useEffect(() => {
  if (!anyDirty) return
  const beforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
  window.addEventListener('beforeunload', beforeUnload)
  return () => window.removeEventListener('beforeunload', beforeUnload)
 }, [anyDirty])

 const heading = <div className="configurationSectionHeading"><div><h2>{title}</h2><p>{description}</p></div>
  {shop && <Button type="submit" form="shop-profile-form" disabled={!dirty}><Save size={17} />Enregistrer</Button>}
 </div>
 if (!shop) return <>{heading}<TableEmptyState icon={Store} title="Aucun shop rattaché" description="Votre administrateur d’organisation peut vous attribuer un shop." /></>

 const value = draft?.value ?? shopProfile(shop)
 const update = (patch: Partial<ShopProfile>, hours?: ShopHoursGroup[]) => {
  setDrafts(current => {
   const previous = current[shop.id]
   const original = previous?.original ?? shopProfile(shop)
   const nextHours = hours ?? previous?.hours
   const next = {
    original,
    value: { ...(previous?.value ?? original), ...patch },
    hours: nextHours && JSON.stringify(nextHours) !== JSON.stringify(readShopHours(original.hours)) ? nextHours : undefined,
   }
   return { ...current, [shop.id]: changed(next) ? next : undefined }
  })
  setFeedback(''); setError('')
 }
 const reset = () => setDrafts(current => ({ ...current, [shop.id]: undefined }))
 const save = () => {
  if (!draft || !dirty) return
  setFeedback(''); setError('')
  try {
   const hours = draft.hours
   const issue = hours && shopHoursError(hours)
   if (issue) throw new Error(issue)
   updateShopProfile(shop.id, hours ? { ...draft.value, hours: formatShopHours(hours) } : draft.value, draft.original)
   reset()
   setFeedback('Informations du shop enregistrées.')
  } catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.') }
 }

 return <>{heading}
  <form id="shop-profile-form" onSubmit={event => { event.preventDefault(); save() }}>
   {feedback && <p role="status" className="configurationFeedback"><CircleCheck size={18} />{feedback}</p>}
   {error && <p role="alert" className="configurationError">{error}</p>}
   {dirty && <p className="configurationUnsaved">Modifications non enregistrées</p>}
   <div className="configurationWorkColumns">
    <div className="configurationContent">
     {shops.length > 1 && <SettingsPanel title="Shop à modifier" icon={Store}>
      <label>Shop<Select aria-label="Shop" value={shop.id} onChange={event => { setSelectedId(event.target.value); setFeedback(''); setError('') }}>
       {shops.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </Select></label>
     </SettingsPanel>}
     <SettingsPanel title="Informations générales" icon={Store}>
      <div className="configurationFields">
       <label>Nom du shop<Input required maxLength={120} value={value.name} onChange={event => update({ name: event.target.value })} /></label>
       <label>Province<Input value={value.province} onChange={event => update({ province: event.target.value })} /></label>
       <ShopLocationFields value={value} existing={shop} onChange={update} />
       <label className="configurationFull">Adresse<textarea rows={3} maxLength={240} value={value.address} onChange={event => update({ address: event.target.value })} /></label>
      </div>
     </SettingsPanel>
     <SettingsPanel title="Coordonnées" icon={Phone}>
      <div className="configurationFields">
       <label>Téléphone de contact<Input type="tel" maxLength={30} value={value.phone} onChange={event => update({ phone: event.target.value })} /></label>
       <label>Adresse e-mail<Input type="email" value={value.email} onChange={event => update({ email: event.target.value })} /></label>
      </div>
     </SettingsPanel>
     <SettingsPanel title="Horaires d’ouverture" icon={Clock3} description="Sélectionnez les jours qui partagent les mêmes créneaux.">
      <ShopHoursSettings groups={draft?.hours ?? readShopHours(value.hours)} previous={value.hours} onChange={hours => update({}, hours)} />
     </SettingsPanel>
    </div>
    <aside className="configurationContext" aria-label="Résumé des paramètres">
     <SettingsPanel title="Résumé du shop" icon={Store}>
      <div className="configurationIntegration"><b>{shop.name}</b><small>{shop.active ? 'Actif' : 'Inactif'}</small></div>
      {shop.code && <dl className="configurationSummary"><dt>Code du shop</dt><dd>{shop.code}</dd></dl>}
      <Link className="button secondary" to={{ pathname: '/parametres', search: new URLSearchParams({ section: 'access', shop: shop.id }).toString() }}>Gérer les membres<ArrowRight size={16} /></Link>
     </SettingsPanel>
    </aside>
   </div>
   {dirty && <div className="configurationSaveBar"><p>Appliquez vos changements après vérification.</p>
    <Button secondary onClick={() => { reset(); setError(''); setFeedback('Modifications annulées.') }}>Annuler les modifications</Button>
    <Button type="submit"><Save size={16} />Enregistrer</Button>
   </div>}
  </form>
 </>
}
