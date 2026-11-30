import { AccessSettingsPanel, defaultSettingsSection, useAccessSession, type AccessSection } from '../access'
import { identityRoleLabels, visibleShops } from '../../domain/identity-access'
import { SettingsLayout, type SettingsSection } from './SettingsLayout'
import { useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bell, Building2, CircleCheck, ClipboardCheck, FileText, Info, Save, ShieldCheck, UserRound } from 'lucide-react'
import { documentNumber, paymentExample, renderMessage, workspaceSettingsError, type SettingsRole } from '../../domain/settings'
import { documentFieldLabels, documentFields } from '../../domain/settings-catalog'
import { Button, FilterTabs, Input, PersonAvatar, Select, TimeSlotEditor, WeekdayPicker } from '../../shared/ui'
import { formatTimeSlot, normaliseClockTime, readTimeSlot } from '../../shared/lib/clock-times'
import { ShopProfileSettings } from './ShopProfileSettings'
import { documentTabs, panels, quotePanels, sections, type SectionId } from './settings-schema'
import { ImageSetting, MonitoringSimulator, NotificationsSettings, setSetting, SettingsFields, SettingsNotice, SettingsPanel, SettingsToggle, TemplateSettings, type SettingsUpdate } from './SettingsPanels'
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
 const shopLabel = managedShops.length === 1 ? 'Mon shop' : 'Mes shops'
 const shopSection = { ...sections.find(item => item.id === 'shops')!, label: shopLabel, description: 'Mettez à jour les coordonnées et les horaires de vos shops.' }
 const assignmentsSection = { id: 'assignments' as const, label: manager ? 'Affectations' : 'Mes activités', icon: ClipboardCheck, description: manager ? 'Attribuez les dossiers et tickets de vos shops.' : 'Consultez les activités qui vous sont attribuées.' }
 const businessSections = sections.filter(item => item.id !== 'access' && item.id !== 'shops' && (
  admin || item.id === 'account' || shopAdmin && (item.id === 'commissioning' || item.id === 'notifications')
 ))
 const accessSections = sections.filter(item => (item.id === 'shops' && !admin) || (item.id === 'access' && admin))
 const visibleSections = platform
  ? [organizationsSection, ...sections.filter(item => item.id === 'access' || item.id === 'account')]
  : shopAdmin
   ? [shopSection, ...businessSections, assignmentsSection]
   : [...businessSections, ...accessSections, ...(admin ? [] : [assignmentsSection])]
 const requestedSection = requested === 'devices' && manager ? (shopAdmin ? 'shops' : 'organization') : requested === 'organization' && shopAdmin ? 'shops' : requested
 const current = visibleSections.find(item => item.id === requestedSection)
  ?? visibleSections.find(item => item.id === defaultSettingsSection(user?.role ?? role))
  ?? visibleSections[0]
 const section = current.id
 const accessSection: AccessSection | undefined = section === 'organizations' || section === 'shops' || section === 'access' || section === 'assignments' || section === 'account' ? section : undefined

 const [settings, setSettings] = useState(readWorkspaceSettings), [personal, setPersonal] = useState(() => readPersonalSettings(role))
 const [saved, setSaved] = useState(() => JSON.stringify([settings, personal])), [feedback, setFeedback] = useState(''), [error, setError] = useState(''), [docTab, setDocTab] = useState('0')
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
    commissioning: { ...settings.commissioning, slots: settings.commissioning.slots.map(value => {
     const { from, to } = readTimeSlot(value)
     return formatTimeSlot({ from: normaliseClockTime(from), to: normaliseClockTime(to) })
    }) },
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
 const example = paymentExample(3000, settings), currency = settings.documents.currency
 const money = (amount: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(amount)
 const renderPanel = (panel: NonNullable<typeof panels.organization>[number]) => <SettingsFields key={panel.title} panel={panel} settings={settings} update={update} onError={setError} />
 let content: ReactNode = <>{panels[section as SectionId]?.map(renderPanel)}</>
 if (section === 'quotes') content = <><FilterTabs label="Rubriques des devis et documents" value={docTab} onChange={setDocTab} options={documentTabs.map((label, i) => ({ value: String(i), label }))} />{quotePanels[Number(docTab)].map(renderPanel)}{docTab === '3' && <SettingsPanel title="Statuts commerciaux" icon={ShieldCheck}><p>La visibilité concerne les listes commerciales. Le cycle de vie et les documents historiques sont conservés.</p>{settings.quoteStatuses.map((rule,index)=><div className="configurationStatusRule" key={rule.status}><b>{rule.status}</b><SettingsToggle label="Visible dans la liste" checked={rule.visible} onChange={visible=>update('quoteStatuses',settings.quoteStatuses.map((r,i)=>i===index?{...r,visible}:r))}/><SettingsToggle label="Activités et notifications" checked={rule.activity} onChange={activity=>update('quoteStatuses',settings.quoteStatuses.map((r,i)=>i===index?{...r,activity}:r))}/></div>)}</SettingsPanel>}{docTab === '4' && <TemplateSettings settings={settings} update={update} />}{docTab === '2' && <SettingsPanel title="Éléments affichés sur les devis" icon={FileText}><div className="configurationFields">{documentFields.map(id => <SettingsToggle key={id} label={documentFieldLabels[id]} checked={settings.documents.fields.includes(id)} onChange={checked => update('documents.fields', checked ? [...settings.documents.fields,id] : settings.documents.fields.filter(f => f !== id))} />)}</div></SettingsPanel>}</>
 if (section === 'notifications') content = <NotificationsSettings settings={settings} update={update} />
 if (section === 'monitoring') content = <>{content}<MonitoringSimulator settings={settings} /></>
 if (section === 'commissioning') content = <>{content}
  <SettingsPanel title="Jours et créneaux de rendez-vous" icon={ClipboardCheck} description="Les rendez-vous existants conservent le créneau déjà enregistré.">
   <div className="configurationSchedule">
    <b>Jours de rendez-vous</b>
    <WeekdayPicker label="Jours de rendez-vous" selected={settings.commissioning.workingDays} onChange={days => update('commissioning.workingDays', days)} />
    <b>Créneaux de rendez-vous</b>
    <TimeSlotEditor slots={settings.commissioning.slots.map(readTimeSlot)} newSlot={{ from: '', to: '' }}
      onChange={slots => update('commissioning.slots', slots.map(formatTimeSlot))} />
   </div>
   <SettingsNotice>Un dossier peut provenir d’un devis accepté ou d’un abonnement à un kit. La fin nécessite une confirmation explicite.</SettingsNotice>
  </SettingsPanel>
 </>
 if (section === 'account') content = <>
  <SettingsPanel title="Préférences du profil" icon={UserRound}><ImageSetting label="Photo de profil" value={personal.photo} onChange={v => updatePersonal('photo', v)} onError={setError} /></SettingsPanel>
  <SettingsToggle label="Utiliser les préférences de l’organisation" checked={personal.inheritOrganization} onChange={v => updatePersonal('inheritOrganization', v)} help="Désactivez pour utiliser vos propres formats, unités et fuseau horaire." />
  <SettingsFields panel={{ title: 'Préférences personnelles', icon: UserRound, fields: [{ path: 'language', label: 'Langue', type: 'select', options: [['fr','Français']] }, { path: 'timezone', label: 'Fuseau horaire', type: 'select', options: ['Africa/Kinshasa','Africa/Lubumbashi'] }, { path: 'dateFormat', label: 'Date', type: 'select', options: [['short','31/08/2026'],['long','31 août 2026']] }, { path: 'powerUnit', label: 'Puissance', type: 'select', options: ['W','kW'] }, { path: 'energyUnit', label: 'Énergie', type: 'select', options: ['Wh','kWh'] }] }} settings={personal} update={updatePersonal} onError={setError} />
  <SettingsPanel title="Notifications personnelles" icon={Bell}>{Object.entries(personal.notifications).map(([key, checked]) => <SettingsToggle key={key} label={{ quotes:'Devis', commissioning:'Mise en service', monitoring:'Monitoring', interventions:'Interventions' }[key] || key} checked={checked} onChange={v => updatePersonal('notifications.' + key, v)} />)}</SettingsPanel>
 </>
 const workspaceName = shopAdmin ? (managedShops.length === 1 ? managedShops[0].name : shopLabel) : platform ? 'Djúa' : settings.organization.name
 return <SettingsLayout workspaceName={workspaceName}
  workspaceLabel={shopAdmin ? 'Périmètre shop' : undefined} logo={shopAdmin ? undefined : settings.organization.logo}
  description={shopAdmin ? 'Gérez les informations de vos shops et votre compte.' : undefined}
  scope={user ? identityRoleLabels[user.role] : 'Mon compte'}
  notice="Démonstration locale · paramètres enregistrés dans ce navigateur. Aucun service externe n’est connecté automatiquement."
  sections={visibleSections} section={section} onSectionChange={chooseSection}>
  {shopAdmin && section === 'shops' ? <ShopProfileSettings title={current.label} description={current.description} shops={managedShops} /> : <>
  <div className="configurationSectionHeading"><div><h2>{current.label}</h2><p>{current.description}</p></div>{editable && <Button type="submit" form="configuration-form" disabled={!dirty}><Save size={17} />Enregistrer</Button>}</div>
  {user && accessSection && <AccessSettingsPanel key={user.id + ':' + section} user={user} data={data} section={accessSection} />}
  {(!accessSection || personalPage) && <form id="configuration-form" onSubmit={e => { e.preventDefault(); save() }}>{!editable && <SettingsNotice>Règles de l’organisation en lecture seule. Seul un administrateur peut les modifier.</SettingsNotice>}{feedback && <p role="status" className="configurationFeedback"><CircleCheck size={18} />{feedback}</p>}{error && <p role="alert" className="configurationError">{error}</p>}{dirty && <p className="configurationUnsaved">Modifications non enregistrées</p>}<div className="configurationWorkColumns"><fieldset disabled={!editable} className="configurationContent">{content}</fieldset><aside className="configurationContext" aria-label="Résumé des paramètres">{section==='quotes' ? <><SettingsPanel title={docTab==='1' ? 'Exemple de numéros' : 'Aperçu de la configuration'} icon={FileText}>{docTab==='1' ? (['quote','order','commissioning','intervention'] as const).map(kind => <div className="configurationIntegration" key={kind}><small>{{quote:'Devis',order:'Commande',commissioning:'Mise en service',intervention:'Intervention'}[kind]}</small><b>{documentNumber(settings,kind,settings.numbering[`${kind}Next`],new Date().toISOString().slice(0,10),'GOM')}</b></div>) : <div className="configurationDocumentPreview" style={{'--document-color': settings.documents.color} as React.CSSProperties}>{settings.documents.logo && <img src={settings.documents.logo} alt="Logo du document" />}<h3>{settings.documents.brand}</h3><small>Simulation · kit de 3 000 {currency}</small><dl><dt>Total</dt><dd>{money(example.total)}</dd><dt>Apport initial</dt><dd>{money(example.deposit)}</dd><dt>{example.duration} mensualités</dt><dd>{money(example.monthly)}</dd><dt>Validité</dt><dd>{settings.quotes.validityDays} jours</dd></dl><p>{renderMessage(settings.documents.validityClause,{validity_days:String(settings.quotes.validityDays)})}</p><p>{settings.documents.footer}</p></div>}</SettingsPanel><SettingsPanel title="Documents historiques" icon={ShieldCheck}><p>Les règles sont copiées dans les nouveaux documents. Les documents finalisés et les devis acceptés conservent leur version d’origine.</p></SettingsPanel></> : section==='account' ? <SettingsPanel title="Résumé du compte" icon={UserRound}><PersonAvatar name={personal.name} src={personal.photo || undefined} size={64} /><h3>{personal.name}</h3><p>{personal.email}</p><small>{settings.organization.name}</small></SettingsPanel> : <SettingsPanel title="Configuration active" icon={CircleCheck}><div className="configurationIntegration"><b>{settings.organization.name}</b><small>{settings.organization.country}</small></div><dl className="configurationSummary"><dt>Shops actifs</dt><dd>{settings.directory.shops.filter(s=>s.active).length}</dd><dt>Membres actifs</dt><dd>{data.users.filter(member => member.organizationId === user?.organizationId && member.status === 'active').length}</dd><dt>Techniciens disponibles</dt><dd>{settings.directory.team.filter(t=>t.available).length}</dd><dt>Modèles publiés</dt><dd>{settings.templates.filter(t=>t.active&&t.publishedVersion).length}</dd></dl></SettingsPanel>}<SettingsPanel title="Bon à savoir" icon={Info}><p>{section==='monitoring' ? 'Les mesures et la connectivité réelles nécessitent un raccordement IoT. Les simulations sont identifiées.' : section==='interventions' ? 'Les changements de capacité concernent les prochaines affectations. Aucun ticket en cours n’est réaffecté automatiquement.' : 'Enregistrez pour appliquer vos valeurs. Vous pouvez changer de rubrique sans perdre vos modifications.'}</p></SettingsPanel></aside></div>{dirty && editable && <div className="configurationSaveBar"><p>Appliquez vos changements après vérification.</p><Button secondary onClick={cancel}>Annuler les modifications</Button><Button type="submit"><Save size={16} />Enregistrer</Button></div>}</form>}
  </>}
 </SettingsLayout>
}
