import { ShopLocationFields } from './ShopLocationFields'
import { useRef, useState, type FormEvent } from 'react'
import { Building2, Check, Clock3, Copy, IdCard, Mail, MapPin, Plus, ShieldCheck, Smartphone } from 'lucide-react'
import { Button, CreationActions, CreationPage, CreationSection, CreationSummary, Drawer, Input, Select } from '../../shared/ui'
import { creatableRoles, identityName, identityRoleLabels, userCreationError, visibleShops, type AccessDirectory, type IdentityUser, type UserDraft } from '../../domain/identity-access'
import { formatShopHours, readShopHours, shopHoursError, type ShopHoursGroup } from '../../domain/shop-hours'
import { emptyOrganizationRegistration, formatOrganizationAddress, organizationRegistrationError, organizationRegistrationFields, type OrganizationRegistration } from '../../domain/organization-registration'
import { changeMembership, createOrganization, createShop, saveShop, inviteUser, type InvitationReceipt, type ShopDraft } from './access-repository'
import { ShopHoursEditor } from './ShopHoursEditor'
export const emptyUser = (): UserDraft => ({ nom: '', postnom: '', prenom: '', email: '', phone: '', role: 'sales', shopIds: [] })
export function NamesAndContact({ value, onChange, prefix = '' }: { value: UserDraft; onChange: (draft: UserDraft) => void; prefix?: string }) {
 const field = (key: keyof Pick<UserDraft, 'nom' | 'postnom' | 'prenom' | 'email' | 'phone'>, label: string, required = false) => <label className="accessField">{label}<Input required={required} value={value[key]} type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'} maxLength={key === 'phone' ? 24 : 150} autoComplete="off" placeholder={key === 'phone' ? '+243…' : undefined} onChange={e => onChange({ ...value, [key]: e.target.value })} /></label>
 return <fieldset className="accessNames"><legend>{prefix || 'Identité et contact'}</legend><div className="accessFormGrid">{field('nom', 'Nom *', true)}{field('postnom', 'Postnom (facultatif)')}{field('prenom', 'Prénom *', true)}</div><p>Au moins un contact : e-mail ou numéro WhatsApp au format international.</p><div className="accessFormGrid">{field('email', 'Adresse e-mail')}{field('phone', 'Numéro WhatsApp')}</div></fieldset>
}
export function InvitationPreview({ receipts, onClose, backLabel }: { receipts: InvitationReceipt[]; onClose: () => void; backLabel?: string }) {
 const [copied, setCopied] = useState(''), [error, setError] = useState('')
 const message = (receipt: InvitationReceipt) => `Bonjour ${receipt.user.prenom},\n\n${receipt.reason}\nOrganisation : ${receipt.organization}\nRôle : ${identityRoleLabels[receipt.user.role]}\n\nConnexion : ${new URL(import.meta.env.BASE_URL + 'connexion', window.location.origin).href}\nIdentifiant : ${receipt.user.email || receipt.user.phone}${receipt.user.email && receipt.user.phone ? '\nAutre identifiant : ' + receipt.user.phone : ''}\nMot de passe temporaire : ${receipt.password}\nValable jusqu’au ${new Date(receipt.expiresAt).toLocaleString('fr-FR')}.\n\nÀ votre première connexion, choisissez un nouveau mot de passe avant d’accéder à votre espace.\n\nCeci est une invitation de démonstration locale. Elle fonctionne uniquement dans ce navigateur. N’utilisez pas de données réelles.`
 const title = 'Invitations préparées'
 const description = 'Les invitations sont prêtes à être copiées et transmises.'
 const content = <>
  <p className="accessDemoNotice">Les mots de passe temporaires s’affichent une seule fois ici. Après fermeture, renouvelez l’invitation si nécessaire. Les comptes ne sont pas partagés entre navigateurs.</p>
  {receipts.map(receipt => <section className="accessReceipt" key={receipt.user.id}>
   <h3>{identityName(receipt.user)}</h3><p>{receipt.user.email ? <Mail size={16} /> : <Smartphone size={16} />}{receipt.user.email || receipt.user.phone}</p>
   <textarea readOnly aria-label={`Message d’invitation de ${identityName(receipt.user)}`} value={message(receipt)} rows={14} />
   <Button secondary onClick={async () => {
    try { await navigator.clipboard.writeText(message(receipt)); setCopied(receipt.user.id); setError('') }
    catch { setError('La copie automatique est indisponible. Sélectionnez le texte du message pour le copier.') }
   }}>{copied === receipt.user.id ? <Check size={16} /> : <Copy size={16} />}{copied === receipt.user.id ? 'Message copié' : 'Copier l’invitation'}</Button>
  </section>)}
  {error && <p role="alert" className="accessError">{error}</p>}
 </>
 return backLabel ? <CreationPage title={title} description={description} backLabel={backLabel} onBack={onClose}>
  <CreationSection title="Messages à transmettre" icon={Mail}><div className="creationForm">{content}</div></CreationSection>
  <footer className="productCreateActions productCreateFooter"><Button onClick={onClose}>Terminer</Button></footer>
 </CreationPage> : <Drawer title={title} subtitle={description} onClose={onClose}><div className="accessDrawerBody">{content}<Button onClick={onClose}>Fermer</Button></div></Drawer>
}
export function CreateUser({ actor, data, organizationId, initialShopId, lockToShop, backLabel, onClose, onCreated }: {
 actor: IdentityUser; data: AccessDirectory; organizationId: string; initialShopId?: string; lockToShop: boolean
 backLabel: string; onClose: () => void; onCreated: (receipts: InvitationReceipt[]) => void
}) {
 const roles = creatableRoles(actor)
 const shops = visibleShops(actor, data).filter(shop => shop.organizationId === organizationId && shop.active)
 const [draft, setDraft] = useState<UserDraft>(() => ({
  ...emptyUser(), role: roles[0], shopIds: initialShopId ? [initialShopId] : actor.role === 'shop-admin' ? shops.map(shop => shop.id) : [],
 }))
 const [error, setError] = useState('')
 const [busy, setBusy] = useState(false)
 const submitting = useRef(false)
 const cancel = () => { if (!submitting.current) onClose() }
 async function submit(event: FormEvent) {
  event.preventDefault()
  if (submitting.current) return
  const issue = userCreationError(actor, organizationId, draft, data)
  if (issue) { setError(issue); return }
  submitting.current = true; setBusy(true); setError('')
  try { onCreated([await inviteUser(organizationId, draft)]) }
  catch (cause) { setError((cause as Error).message) }
  finally { submitting.current = false; setBusy(false) }
 }
 return <CreationPage title="Créer un utilisateur" description="Renseignez son identité, son rôle et les shops auxquels il aura accès." backLabel={backLabel} onBack={cancel}
  summary={<CreationSummary title="Résumé de l’accès" icon={IdCard} items={[
   { label: 'Utilisateur', value: identityName(draft) || '—' },
   { label: 'Rôle', value: identityRoleLabels[draft.role] },
   { label: 'Shops', value: draft.role === 'admin' ? 'Tous les shops' : shops.filter(shop => draft.shopIds.includes(shop.id)).map(shop => shop.name).join(', ') || '—' },
  ]} />}>
  <form className="creationForm" onSubmit={submit}>
   <fieldset className="creationFields" disabled={busy}>
    <CreationSection title="Identité et coordonnées" icon={IdCard}><NamesAndContact value={draft} onChange={setDraft} /></CreationSection>
    <CreationSection title="Rôle et périmètre" icon={ShieldCheck}>
     <label className="accessField">Rôle<Select value={draft.role} onChange={event => {
      const role = event.target.value as UserDraft['role']
      setDraft({ ...draft, role, shopIds: role === 'admin' ? [] : lockToShop && initialShopId ? [initialShopId] : draft.shopIds })
     }}>{roles.map(role => <option key={role} value={role}>{identityRoleLabels[role]}</option>)}</Select></label>
     {draft.role === 'admin' ? <p>Accès à tous les shops de l’organisation.</p> : lockToShop
      ? <p>Shop attribué <b>{shops.find(shop => shop.id === initialShopId)?.name}</b></p>
      : <ShopChoices shops={shops} selected={draft.shopIds} onChange={shopIds => setDraft({ ...draft, shopIds })} />}
    </CreationSection>
   </fieldset>
   {error && <p role="alert" className="accessError">{error}</p>}
   <CreationActions onCancel={cancel} disabled={busy}><Button type="submit" disabled={busy}>{busy ? 'Préparation…' : 'Créer et préparer l’invitation'}</Button></CreationActions>
  </form>
 </CreationPage>
}
export function ShopChoices({ shops, selected, onChange }: { shops: AccessDirectory['shops']; selected: string[]; onChange: (value: string[]) => void }) { return <fieldset className="accessShopChoices"><legend>Shops attribués</legend>{shops.length ? shops.map(shop => <label key={shop.id}><input type="checkbox" checked={selected.includes(shop.id)} onChange={e => onChange(e.target.checked ? [...selected, shop.id] : selected.filter(id => id !== shop.id))} /><span><b>{shop.name}</b><small>{shop.city} · {shop.commune}</small></span></label>) : <p>Créez d’abord un shop dans cette organisation.</p>}</fieldset> }
export function MembershipEditor({ actor, target, data, onClose, onSaved }: { actor: IdentityUser; target: IdentityUser; data: AccessDirectory; onClose: () => void; onSaved: () => void }) {
 const [selected, setSelected] = useState(target.shopIds), [error, setError] = useState(''), shops = visibleShops(actor, data).filter(shop => shop.organizationId === target.organizationId && shop.active), locked = target.shopIds.filter(id => !shops.some(shop => shop.id === id))
 return <Drawer title="Affecter aux shops" subtitle={identityName(target)} onClose={onClose}><form className="accessDrawerBody" onSubmit={e => { e.preventDefault(); try { changeMembership(target.id, selected); onSaved() } catch (cause) { setError((cause as Error).message) } }}><p>Ajoutez ou retirez les shops accessibles. Un utilisateur sans shop conserve son compte, sans accès aux activités.</p><ShopChoices shops={shops} selected={selected} onChange={value => setSelected([...new Set([...locked, ...value])])} />{!!locked.length && <p>Les affectations hors de votre périmètre sont conservées.</p>}{error && <p role="alert" className="accessError">{error}</p>}<footer className="accessActions"><Button secondary onClick={onClose}>Annuler</Button><Button type="submit">Enregistrer les affectations</Button></footer></form></Drawer>
}
export function ShopEditor({ shop, administrators = [], onClose, onSaved }: { shop?: AccessDirectory['shops'][number]; administrators?: IdentityUser[]; onClose: () => void; onSaved: (shop: AccessDirectory['shops'][number]) => void }) {
 const [draft, setDraft] = useState<ShopDraft>(() => ({ name: shop?.name || '', city: shop?.city || '', commune: shop?.commune || '', address: shop?.address || '', phone: shop?.phone || '', code: shop?.code || '', province: shop?.province || '', email: shop?.email || '', hours: shop?.hours || '', active: shop?.active ?? true }))
 const [hours, setHours] = useState<ShopHoursGroup[]>()
 const [administratorId, setAdministratorId] = useState('')
 const selectedAdministrator = administrators.find(user => user.id === administratorId)
 const [error, setError] = useState('')
 function submit(event: FormEvent) {
  event.preventDefault()
  try {
   const issue = hours && shopHoursError(hours)
   if (issue) throw new Error(issue)
   const profile = { ...draft, hours: hours ? formatShopHours(hours) : draft.hours }
   onSaved(shop ? saveShop(profile, shop.id) : createShop(profile, administratorId))
  } catch (cause) {
   setError((cause as Error).message)
  }
 }
 const fields = <>
   <label className="accessField">Nom du shop
    <Input required maxLength={120} value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} />
   </label>
   <label className="accessField">Province
    <Input value={draft.province || ''} onChange={event => setDraft({ ...draft, province: event.target.value })} />
   </label>
   <div className="accessFormGrid">
    <ShopLocationFields value={draft} existing={shop} onChange={location => setDraft({ ...draft, ...location })} />
   </div>
   <label className="accessField">Adresse du shop
    <Input required={!shop || Boolean(shop.address?.trim())} maxLength={240} value={draft.address} onChange={event => setDraft({ ...draft, address: event.target.value })} placeholder="Avenue, numéro ou point de repère" />
   </label>
   <div className="accessFormGrid">
    <label className="accessField">Téléphone de contact
     <Input required={!shop || Boolean(shop.phone?.trim())} type="tel" maxLength={30} value={draft.phone} onChange={event => setDraft({ ...draft, phone: event.target.value })} placeholder="+243…" />
    </label>
    <label className="accessField">E-mail du shop
     <Input type="email" value={draft.email || ''} onChange={event => setDraft({ ...draft, email: event.target.value })} />
    </label>
   </div>
   {shop && <>
    <label className="accessField">Code du shop<Input value={draft.code || ''} onChange={event => setDraft({ ...draft, code: event.target.value })} /></label>
    <label><Input type="checkbox" checked={draft.active} onChange={event => setDraft({ ...draft, active: event.target.checked })} /> Shop actif</label>
   </>}
 </>
 const hoursEditor = <ShopHoursEditor groups={hours ?? readShopHours(draft.hours || '')} previous={draft.hours || ''} onChange={setHours} />
 const errorMessage = error && <p role="alert" className="accessError">{error}</p>
 if (shop) return <Drawer title="Modifier le shop" subtitle="Renseignez la localisation et les coordonnées du shop." onClose={onClose}>
  <form className="accessDrawerBody" onSubmit={submit}>{fields}<section aria-label="Horaires d’ouverture"><h3>Horaires d’ouverture</h3>{hoursEditor}</section>{errorMessage}
   <footer className="accessActions"><Button secondary onClick={onClose}>Annuler</Button><Button type="submit">Enregistrer le shop</Button></footer>
  </form>
 </Drawer>
 return <CreationPage title="Créer un shop" description="Renseignez la localisation et les coordonnées du shop." backLabel="Retour aux shops" onBack={onClose}
  summary={<CreationSummary title="Résumé du shop" icon={MapPin} items={[
   { label: 'Nom du shop', value: draft.name.trim() || '—' },
   { label: 'Localisation', value: [draft.commune, draft.city, draft.province].filter(Boolean).join(' · ') || '—' },
   { label: 'Téléphone', value: draft.phone.trim() || '—' },
   { label: 'Administrateur', value: selectedAdministrator ? identityName(selectedAdministrator) : 'Non attribué' },
  ]} />}>
  <form className="creationForm" onSubmit={submit}>
   <CreationSection title="Informations du shop" icon={MapPin}><div className="creationFields">{fields}</div></CreationSection>
   <CreationSection title="Horaires d’ouverture" icon={Clock3}>{hoursEditor}</CreationSection>
   <CreationSection title="Administrateur du shop" icon={ShieldCheck}>
    <label className="accessField">Administrateur de shop (facultatif)
     <Select value={administratorId} onChange={event => setAdministratorId(event.target.value)}>
      <option value="">Aucun administrateur sélectionné</option>
      {[...administrators].sort((a, b) => identityName(a).localeCompare(identityName(b), 'fr')).map(user => <option key={user.id} value={user.id}>{identityName(user)}{user.email ? ` · ${user.email}` : ''}</option>)}
     </Select>
    </label>
    <p className="accessHint">{administrators.length ? 'Cette personne aura accès au nouveau shop et conservera ses autres affectations.' : 'Aucun administrateur de shop actif dans cette organisation.'}</p>
   </CreationSection>
   {errorMessage}
   <CreationActions onCancel={onClose}><Button type="submit">Créer le shop</Button></CreationActions>
  </form>
 </CreationPage>
}
function OrganizationRegistrationFields({ draft, onChange }: { draft: OrganizationRegistration; onChange: (draft: OrganizationRegistration) => void }) {
 const field = (key: keyof OrganizationRegistration) => {
  const { label, maxLength } = organizationRegistrationFields[key]
  const required = key !== 'website'
  const type = key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'
  return <label className="accessField">{required ? `${label} *` : `${label} (facultatif)`}
   <Input required={required} type={type} value={draft[key] ?? ''} maxLength={maxLength} inputMode={key === 'website' ? 'url' : undefined}
    onChange={event => onChange({ ...draft, [key]: event.target.value })} />
  </label>
 }

 return <>
  <CreationSection title="Informations générales" icon={Building2}>
   <div className="accessFormGrid">{field('name')}{field('legalName')}{field('phone')}{field('email')}{field('website')}</div>
  </CreationSection>
  <CreationSection title="Adresse de l’organisation" icon={MapPin}>
   <div className="creationFields">
    <div className="accessFormGrid">{field('country')}{field('city')}</div>
    <div className="accessFormGrid">{field('avenue')}{field('streetNumber')}</div>
    {field('district')}
   </div>
  </CreationSection>
  <CreationSection title="Informations légales" icon={ShieldCheck}>
   <div className="accessFormGrid">{field('taxId')}{field('registration')}</div>
  </CreationSection>
 </>
}

export function CreateOrganization({ onClose, onCreated }: { onClose: () => void; onCreated: (receipts: InvitationReceipt[]) => void }) {
 const [step, setStep] = useState(0)
 const [organization, setOrganization] = useState(emptyOrganizationRegistration)
 const [admins, setAdmins] = useState<UserDraft[]>([emptyUser(), emptyUser()])
 const [error, setError] = useState('')
 const [busy, setBusy] = useState(false)
 const submitting = useRef(false)
 const cancel = () => { if (!submitting.current) onClose() }
 async function submit(event: FormEvent) {
  event.preventDefault()
  if (submitting.current) return
  setError('')
  if (step === 0) {
   const issue = organizationRegistrationError(organization)
   if (issue) { setError(issue); return }
  }
  if (step === 1 && admins.some(admin => !admin.nom.trim() || !admin.prenom.trim() || !admin.email.trim() && !admin.phone.trim())) {
   setError('Renseignez le nom, le prénom et un contact pour chaque administrateur.'); return
  }
  if (step < 2) { setStep(step + 1); return }
  submitting.current = true; setBusy(true)
  try { onCreated(await createOrganization(organization, admins)) }
  catch (cause) { setError((cause as Error).message) }
  finally { submitting.current = false; setBusy(false) }
 }
 const steps = ['Organisation', 'Administrateurs', 'Vérification']
 return <CreationPage title="Créer une organisation" description="Renseignez l’organisation et désignez ses premiers administrateurs."
  backLabel="Retour aux organisations" onBack={cancel} summary={<CreationSummary title="Résumé de l’organisation" icon={Building2} items={[
   { label: 'Nom de l’organisation', value: organization.name.trim() || '—' },
   { label: 'Pays', value: organization.country.trim() || '—' }, { label: 'Administrateurs', value: admins.length },
  ]} />}>
  <form onSubmit={submit} className="creationForm">
   <ol className="accessSteps" aria-label="Étapes de création">{steps.map((label, index) => <li key={label} aria-current={step === index ? 'step' : undefined}><span>{index + 1}</span>{label}</li>)}</ol>
   {step === 0 && <OrganizationRegistrationFields draft={organization} onChange={setOrganization} />}
   {step === 1 && <CreationSection title="Premiers administrateurs" icon={IdCard}>
    <div className="creationForm">{admins.map((admin, index) => <div className="accessAdminForm" key={index}>
     <NamesAndContact prefix={`Administrateur ${index + 1}`} value={admin} onChange={value => setAdmins(admins.map((item, i) => i === index ? value : item))} />
     {admins.length > 2 && <button type="button" className="accessTextButton" onClick={() => setAdmins(admins.filter((_, i) => i !== index))}>Retirer cet administrateur</button>}
    </div>)}</div>
    {admins.length < 3 && <Button secondary onClick={() => setAdmins([...admins, emptyUser()])}><Plus size={16} />Ajouter un troisième administrateur</Button>}
   </CreationSection>}
   {step === 2 && <>
    <CreationSection title="Vérifier l’organisation" icon={Building2}>
     <dl className="detailFacts">
      <dt>Nom de l’organisation</dt><dd>{organization.name}</dd>
      <dt>Dénomination sociale</dt><dd>{organization.legalName}</dd>
      <dt>Téléphone principal</dt><dd>{organization.phone}</dd>
      <dt>E-mail principal</dt><dd>{organization.email}</dd>
      <dt>Adresse</dt><dd>{formatOrganizationAddress(organization, organization.country)}</dd>
      <dt>Identifiant fiscal</dt><dd>{organization.taxId}</dd>
      <dt>Numéro RCCM</dt><dd>{organization.registration}</dd>
      {organization.website?.trim() && <><dt>Site web</dt><dd>{organization.website}</dd></>}
     </dl>
    </CreationSection>
    <CreationSection title="Vérifier les accès" icon={ShieldCheck}>
     <p>Ces personnes pourront gérer l’organisation et tous ses shops.</p>
     <ul>{admins.map((admin, index) => <li key={index}>{identityName(admin)} · {admin.email || admin.phone}</li>)}</ul>
    </CreationSection>
   </>}
   {error && <p role="alert" className="accessError">{error}</p>}
   <CreationActions onCancel={cancel} disabled={busy}>
    {step > 0 && <Button secondary disabled={busy} onClick={() => { setError(''); setStep(step - 1) }}>Précédent</Button>}
    <Button type="submit" disabled={busy}>{busy ? 'Création…' : step === 2 ? 'Créer l’organisation' : 'Continuer'}</Button>
   </CreationActions>
  </form>
 </CreationPage>
}
