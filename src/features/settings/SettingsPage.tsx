import { AccessSettingsPanel, defaultSettingsSection, useAccessSession, type AccessSection } from '../access'
import { visibleShops } from '../../domain/identity-access'
import { SettingsLayout, type SettingsSection } from './SettingsLayout'
import { useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bell, Building2, CircleCheck, ClipboardCheck, Info, Save, ShieldCheck, UserRound } from 'lucide-react'
import { workspaceSettingsError, type SettingsRole } from '../../domain/settings'
import { Button, FilterTabs, PersonAvatar, ProfileCard } from '../../shared/ui'
import { normaliseClockTime } from '../../shared/lib/clock-times'
import { PaymentDurations } from './PaymentDurations'
import { NotificationsSettings } from './NotificationsSettings'
import { ShopCommissioningSettings } from './ShopCommissioningSettings'
import { ShopNotificationSettings } from './ShopNotificationSettings'
import { ShopProfileSettings } from './ShopProfileSettings'
import { documentTabs, panels, quotePanels, sections, type DocumentTab, type SectionId, type SettingPanel } from './settings-schema'
import { ImageSetting, setSetting, SettingsFields, SettingsNotice, SettingsPanel, SettingsToggle, type SettingsUpdate } from './SettingsPanels'
import { readPersonalSettings, readWorkspaceSettings, saveSettingsBundle } from './settings-repository'
import './settings-page.css'

const organizationsSection: SettingsSection & { id: 'organizations' } = { id: 'organizations', label: 'Organisations', icon: Building2, description: 'Créez les espaces clients et leurs premiers administrateurs.' }

export function SettingsPage({ role }: { role: SettingsRole }) {
 const { user, data } = useAccessSession(true)
 const admin = user?.role === 'admin'
 const shopAdmin = user?.role === 'shop-admin'
 const manager = admin || shopAdmin
 const platform = user?.role === 'platform-admin'
 const [params, setParams] = useSearchParams()
 const requested = params.get('section')
 const managedShops = shopAdmin ? visibleShops(user, data) : []
 const activeShops = managedShops.filter(shop => shop.active)
 const shopLabel = managedShops.length === 1 ? 'Mon shop' : 'Mes shops'
 const shopSection = { ...sections.find(item => item.id === 'shops')!, label: shopLabel, description: 'Mettez à jour les coordonnées et les horaires de vos shops.' }
 const assignmentsSection = { id: 'assignments' as const, label: manager ? 'Affectations' : 'Mes activités', icon: ClipboardCheck, description: manager ? 'Attribuez les dossiers et tickets de vos shops.' : 'Consultez les activités qui vous sont attribuées.' }
 const businessSections = sections.filter(item => item.id !== 'access' && item.id !== 'shops' && (
  item.id === 'commissioning' ? shopAdmin : admin || item.id === 'account' || shopAdmin && item.id === 'notifications'
 ))
 const visibleSections = platform
  ? [organizationsSection, ...sections.filter(item => item.id === 'access' || item.id === 'account')]
  : shopAdmin
   ? [shopSection, ...businessSections, assignmentsSection]
   : admin ? businessSections : [...businessSections, ...sections.filter(item => item.id === 'shops'), assignmentsSection]
 const requestedSection = requested === 'devices' && manager ? (shopAdmin ? 'shops' : 'organization') : requested === 'organization' && shopAdmin ? 'shops' : requested
 const current = visibleSections.find(item => item.id === requestedSection)
  ?? visibleSections.find(item => item.id === defaultSettingsSection(user?.role ?? role))
  ?? visibleSections[0]
 const section = current.id
 const accessSection: AccessSection | undefined = section === 'organizations' || section === 'shops' || section === 'access' || section === 'assignments' || section === 'account' ? section : undefined

 const [settings, setSettings] = useState(readWorkspaceSettings), [personal, setPersonal] = useState(() => readPersonalSettings(role))
 const [saved, setSaved] = useState(() => JSON.stringify([settings, personal])), [feedback, setFeedback] = useState(''), [error, setError] = useState(''), [docTab, setDocTab] = useState<DocumentTab>('commercial')
 const dirty = JSON.stringify([settings, personal]) !== saved
 const personalPage = section === 'account', editable = personalPage || admin && !accessSection
 useEffect(() => {
  if (!requested || requestedSection === section) return
  const next = new URLSearchParams(params)
  next.set('section', section)
  setParams(next, { replace: true })
 }, [params, requested, requestedSection, section, setParams])
 const chooseSection = (id: string) => {
  const next = new URLSearchParams({ section: id })
  const organizationId = params.get('organization')
  if (platform && organizationId) next.set('organization', organizationId)
  setParams(next); setError(''); setFeedback('')
 }
 const update: SettingsUpdate = (path, value) => { setSettings(s => setSetting(s, path, value)); setFeedback(''); setError('') }
 const updatePersonal: SettingsUpdate = (path, value) => { setPersonal(s => setSetting(s, path, value)); setFeedback(''); setError('') }
 useEffect(() => { const guard = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault() }; window.addEventListener('beforeunload', guard); return () => window.removeEventListener('beforeunload', guard) }, [dirty])
 const save = () => {
  setError(''); setFeedback('')
  try {
   const n = settings.notifications
   const next = { ...settings,
    notifications: { ...n, dailyTime: normaliseClockTime(n.dailyTime), quietStart: normaliseClockTime(n.quietStart), quietEnd: normaliseClockTime(n.quietEnd) },
   }
   if (admin) { const issue = workspaceSettingsError(next, Boolean(user)); if (issue) throw new Error(issue) }
   if (!personal.name.trim()) throw new Error('Vérifiez votre identité dans Mon compte.')
   saveSettingsBundle(role,{...(admin&&JSON.stringify(JSON.parse(saved)[0])!==JSON.stringify(next)?{workspace:next}:{}),personal})
   const latest = readWorkspaceSettings(), profile = readPersonalSettings(role)
   setSettings(latest); setPersonal(profile); setSaved(JSON.stringify([latest, profile])); setFeedback('Configuration enregistrée et appliquée dans ce navigateur.')
  } catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible. Vérifiez le stockage du navigateur.') }
 }
 const cancel = () => { const latest = readWorkspaceSettings(), profile = readPersonalSettings(role); setSettings(latest); setPersonal(profile); setSaved(JSON.stringify([latest,profile])); setError(''); setFeedback('Modifications annulées.') }
 const renderPanel = (panel: SettingPanel, children?: ReactNode) => <SettingsFields key={panel.title} panel={panel} settings={settings} update={update} onError={setError}>{children}</SettingsFields>
 let content: ReactNode = <>{panels[section as SectionId]?.map(panel => renderPanel(panel))}</>
 if (section === 'quotes') content = <>
  <FilterTabs label="Rubriques des devis et documents" value={docTab} onChange={setDocTab} options={documentTabs} />
  {quotePanels[docTab].map(panel => renderPanel(panel, docTab === 'commercial' &&
   <PaymentDurations quotes={settings.quotes} onChange={quotes => update('quotes', quotes)} />
  ))}
  {docTab === 'validity' && <SettingsPanel title="Statuts commerciaux" icon={ShieldCheck}>
   <p>La visibilité concerne les listes commerciales. Le cycle de vie et les documents historiques sont conservés.</p>
   {settings.quoteStatuses.map((rule, index) => <div className="configurationStatusRule" key={rule.status}>
    <b>{rule.status}</b>
    <SettingsToggle label="Visible dans la liste" checked={rule.visible} onChange={visible => update('quoteStatuses', settings.quoteStatuses.map((item, i) => i === index ? { ...item, visible } : item))} />
    <SettingsToggle label="Activités et notifications" checked={rule.activity} onChange={activity => update('quoteStatuses', settings.quoteStatuses.map((item, i) => i === index ? { ...item, activity } : item))} />
   </div>)}
  </SettingsPanel>}
 </>
 if (section === 'organization') {
  const { name, country, email, phone, address, logo } = settings.organization
  content = <>
   <div className="configurationOrganizationProfile">
    <ProfileCard title="Informations générales" name={name} image={logo || undefined} facts={[
     { label: 'Pays', value: country || 'Non renseigné' },
     { label: 'Contact principal · e-mail', value: email || 'Non renseigné' },
     { label: 'Téléphone', value: phone || 'Non renseigné' },
     { label: 'Adresse', value: address || 'Non renseignée' },
    ]} />
   </div>
   {content}
  </>
 }
 if (section === 'notifications' && admin) content = <NotificationsSettings notifications={settings.notifications} rules={settings.notifications.rules}
  onRulesChange={rules => update('notifications.rules', rules)} update={update} />
 if (section === 'account') content = <>
  <SettingsPanel title="Préférences du profil" icon={UserRound}><ImageSetting label="Photo de profil" value={personal.photo} onChange={v => updatePersonal('photo', v)} onError={setError} /></SettingsPanel>
  <SettingsToggle label="Utiliser les préférences de l’organisation" checked={personal.inheritOrganization} onChange={v => updatePersonal('inheritOrganization', v)} help="Désactivez pour utiliser vos propres formats, unités et fuseau horaire." />
  <SettingsFields panel={{ title: 'Préférences personnelles', icon: UserRound, fields: [{ path: 'language', label: 'Langue', type: 'select', options: [['fr','Français']] }, { path: 'timezone', label: 'Fuseau horaire', type: 'select', options: ['Africa/Kinshasa','Africa/Lubumbashi'] }, { path: 'dateFormat', label: 'Date', type: 'select', options: [['short','31/08/2026'],['long','31 août 2026']] }, { path: 'powerUnit', label: 'Puissance', type: 'select', options: ['W','kW'] }, { path: 'energyUnit', label: 'Énergie', type: 'select', options: ['Wh','kWh'] }] }} settings={personal} update={updatePersonal} onError={setError} />
  <SettingsPanel title="Notifications personnelles" icon={Bell}>{Object.entries(personal.notifications).map(([key, checked]) => <SettingsToggle key={key} label={{ quotes:'Devis', commissioning:'Mise en service', monitoring:'Monitoring', interventions:'Interventions' }[key] || key} checked={checked} onChange={v => updatePersonal('notifications.' + key, v)} />)}</SettingsPanel>
 </>
 const shopSettings = shopAdmin && (section === 'commissioning' || section === 'notifications')
 const workspaceName = shopAdmin ? (managedShops.length === 1 ? managedShops[0].name : shopLabel) : platform ? 'Djúa' : settings.organization.name
 return <SettingsLayout workspaceName={workspaceName}
  workspaceLabel={shopAdmin ? 'Périmètre shop' : undefined} logo={shopAdmin ? undefined : settings.organization.logo}
  description={shopAdmin ? 'Gérez les informations de vos shops et votre compte.' : undefined}
  notice="Démonstration locale · paramètres enregistrés dans ce navigateur. Aucun service externe n’est connecté automatiquement."
  sections={visibleSections} section={section} onSectionChange={chooseSection}>
  {shopAdmin && <>
   <div hidden={section !== 'commissioning'}><ShopCommissioningSettings title="Mise en service" description="Gérez la création et les rendez-vous de mise en service." shops={activeShops} /></div>
   <div hidden={section !== 'notifications'}><ShopNotificationSettings shops={activeShops} /></div>
  </>}
  {shopAdmin && section === 'shops' ? <ShopProfileSettings title={current.label} description={current.description} shops={managedShops} /> : !shopSettings && <>
  <div className="configurationSectionHeading"><div><h2>{current.label}</h2><p>{current.description}</p></div>{editable && <Button type="submit" form="configuration-form" disabled={!dirty}><Save size={17} />Enregistrer</Button>}</div>
  {user && accessSection && <AccessSettingsPanel key={user.id + ':' + section} user={user} data={data} section={accessSection} />}
  {(!accessSection || personalPage) && <form id="configuration-form" onSubmit={event => { event.preventDefault(); if (editable && dirty) save() }}>
   {!editable && <SettingsNotice>Règles de l’organisation en lecture seule. Seul un administrateur peut les modifier.</SettingsNotice>}
   {feedback && <p role="status" className="configurationFeedback"><CircleCheck size={18} />{feedback}</p>}
   {error && <p role="alert" className="configurationError">{error}</p>}
   {dirty && <p className="configurationUnsaved">Modifications non enregistrées</p>}
   <div className="configurationWorkColumns">
    <fieldset disabled={!editable} className="configurationContent">{content}</fieldset>
    {personalPage && <aside className="configurationContext" aria-label="Résumé des paramètres">
     <SettingsPanel title="Résumé du compte" icon={UserRound}>
      <PersonAvatar name={personal.name} src={personal.photo || undefined} size={64} />
      <h3>{personal.name}</h3><p>{personal.email}</p><small>{settings.organization.name}</small>
     </SettingsPanel>
     <SettingsPanel title="Bon à savoir" icon={Info}><p>Enregistrez pour appliquer vos valeurs. Vous pouvez changer de rubrique sans perdre vos modifications.</p></SettingsPanel>
    </aside>}
   </div>
   {dirty && editable && <div className="configurationSaveBar"><p>Appliquez vos changements après vérification.</p>
    <Button secondary onClick={cancel}>Annuler les modifications</Button><Button type="submit"><Save size={16} />Enregistrer</Button>
   </div>}
  </form>}
  </>}
 </SettingsLayout>
}
