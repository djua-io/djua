import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bell, Building2, Calculator, ChartNoAxesCombined, CircleCheck, ClipboardCheck, FileText, Info, LockKeyhole, Radio, Save, ShieldCheck, Store, UserRound, UsersRound, Wrench, type LucideIcon } from 'lucide-react'
import { commissioningChecks, commissioningStatuses } from '../../domain/commissioning'
import { canManageOrganizationSettings, workspaceSettingsError, type SettingsRole, type WorkspaceSettings } from '../../domain/settings'
import { Button, Card, DataTable, FilterTabs, Input, Select, TableEmptyState } from '../../shared/ui'
import { fieldTeam } from '../operations'
import { shopDirectory } from './shop-directory'
import { readPersonalSettings, readWorkspaceSettings, savePersonalSettings, saveWorkspaceSettings } from './settings-repository'
import './settings-page.css'

const sections = [
  { id: 'organization', label: 'Organisation', icon: Building2, description: 'Identité et coordonnées de l’espace de travail.' },
  { id: 'access', label: 'Utilisateurs & accès', icon: UsersRound, description: 'Rôles et périmètres de visibilité dans Djúa.' },
  { id: 'shops', label: 'Shops & équipes', icon: Store, description: 'Implantation du réseau et couverture des équipes terrain.' },
  { id: 'sizing', label: 'Dimensionnement', icon: Calculator, description: 'Préparer les hypothèses techniques des futurs dimensionnements.' },
  { id: 'quotes', label: 'Devis & documents', icon: FileText, description: 'Préparer les conditions des documents Orange Énergie.' },
  { id: 'commissioning', label: 'Mise en service', icon: ClipboardCheck, description: 'Du devis accepté à la validation de l’installation.' },
  { id: 'monitoring', label: 'Monitoring & alertes', icon: Radio, description: 'Préparer les seuils de surveillance et qualifier les anomalies.' },
  { id: 'interventions', label: 'Interventions', icon: Wrench, description: 'Affectation des tickets et règles de résolution.' },
  { id: 'notifications', label: 'Notifications', icon: Bell, description: 'Préparer vos abonnements aux événements importants.' },
  { id: 'reports', label: 'Rapports & données', icon: ChartNoAxesCombined, description: 'Périmètres d’analyse et disponibilité des données.' },
  { id: 'account', label: 'Mon compte', icon: UserRound, description: 'Coordonnées personnelles et accès au compte.' },
] as const
type SectionId = typeof sections[number]['id']
function Panel({ title, description, icon: Icon, children }: { title: string; description?: string; icon: LucideIcon; children: ReactNode }) {
  return <Card className="configurationCard"><div className="configurationCardHeading"><Icon size={22} /><div><h3>{title}</h3>{description && <p>{description}</p>}</div></div>{children}</Card>
}
function Notice({ children }: { children: ReactNode }) { return <div className="configurationNotice"><Info size={19} /><p>{children}</p></div> }
function Check({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="configurationCheck"><Input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} /><span><b>{label}</b><small>{description}</small></span></label>
}
function Rules({ items }: { items: string[] }) { return <ul className="configurationRules">{items.map(item => <li key={item}><CircleCheck size={18} /><span>{item}</span></li>)}</ul> }
const roleDescriptions = [
  ['Administrateur', 'Organisation entière', 'Configuration du réseau, règles métier et rapports par province, ville ou shop.'],
  ['Responsable de shop', 'Shop et équipe rattachés', 'Suivi du shop et rapports de son équipe. Règles de l’organisation en lecture seule.'],
  ['Commercial', 'Portefeuille du commercial', 'Création des dimensionnements et devis, suivi des opérations et rapports de son portefeuille.'],
  ['Technicien', 'Activités terrain affectées', 'Mise en service, parc et interventions. Rapports des dossiers et tickets affectés.'],
]

export function SettingsPage({ role }: { role: SettingsRole }) {
  const admin = canManageOrganizationSettings(role)
  const [section, setSection] = useState<SectionId>('organization')
  const [settings, setSettings] = useState(readWorkspaceSettings)
  const [personal, setPersonal] = useState(() => readPersonalSettings(role))
  const [saved, setSaved] = useState(() => JSON.stringify([settings, personal]))
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [city, setCity] = useState('Tous')
  const current = sections.find(item => item.id === section)!
  const dirty = JSON.stringify([settings, personal]) !== saved
  const scopeShops = admin ? shopDirectory : shopDirectory.filter(shop => shop.id === 'shop-gombe')
  const visibleShops = scopeShops.filter(shop => (city === 'Tous' || shop.city === city) && `${shop.name} ${shop.city} ${shop.manager}`.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr')))
  const update = <K extends keyof WorkspaceSettings>(key: K, patch: Partial<WorkspaceSettings[K]>) => { setSettings(previous => ({ ...previous, [key]: { ...previous[key], ...patch } })); setFeedback(''); setError('') }
  const organizationField = (label: string, key: keyof WorkspaceSettings['organization'], type = 'text') => <label className={key === 'address' ? 'configurationFull' : undefined}>{label}<Input required={key === 'name' || key === 'email'} type={type} value={settings.organization[key]} onChange={event => update('organization', { [key]: event.target.value })} /></label>
  const editable = admin || section === 'account' || section === 'notifications'
  const save = () => {
    setFeedback(''); setError('')
    try {
      // Validate before writing either scope, so an invalid policy never appears saved.
      if (admin) { const issue = workspaceSettingsError(settings); if (issue) throw new Error(issue) }
      savePersonalSettings(role, personal)
      if (admin) saveWorkspaceSettings(role, settings)
      setSaved(JSON.stringify([settings, personal])); setFeedback('Modifications enregistrées dans ce navigateur.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible. Vérifiez le stockage du navigateur.') }
  }

  return <section className="workspacePage configurationPage">
    <div className="configurationPageHeading"><div><h1>Paramètres</h1><p>Votre organisation, vos équipes et les règles de chaque étape du parcours client.</p></div><span className="configurationScope"><ShieldCheck size={17} />{admin ? 'Organisation entière' : 'Shop Gombe'}</span></div>
    <div className="configurationLocal"><Info size={17} /><span>Environnement de démonstration · configuration conservée dans ce navigateur.</span></div>
    <label className="configurationMobileNav">Rubrique des paramètres<Select value={section} onChange={event => { setSection(event.target.value as SectionId); setFeedback(''); setError('') }}>{sections.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</Select></label>
    <div className="configurationLayout">
      <aside className="configurationNav"><div className="configurationIdentity"><span>OE</span><div><b>{settings.organization.name}</b><small>{admin ? 'Administration du réseau' : 'Responsable de shop'}</small></div></div><nav aria-label="Rubriques des paramètres">{sections.map(({ id, label, icon: Icon }) => <button type="button" key={id} aria-current={section === id ? 'page' : undefined} onClick={() => { setSection(id); setFeedback(''); setError('') }}><Icon size={19} /><span>{label}</span></button>)}</nav></aside>
      <div className="configurationContent">
        <form onSubmit={event => { event.preventDefault(); save() }}>
          <div className="configurationSectionHeading"><div><h2>{current.label}</h2><p>{current.description}</p></div>{editable && <Button type="submit" disabled={!dirty}><Save size={17} />Enregistrer</Button>}</div>
          {!admin && !['account', 'notifications'].includes(section) && <Notice>Les règles sont définies par l’administrateur Orange Énergie. Votre périmètre est limité à votre shop ; cette rubrique est en lecture seule.</Notice>}
          {feedback && <p role="status" className="configurationFeedback"><CircleCheck size={18} />{feedback}</p>}{error && <p role="alert" className="configurationError">{error}</p>}
          {dirty && <p className="configurationUnsaved">Modifications non enregistrées</p>}
          {section === 'organization' && <Panel title="Informations générales" icon={Building2} description="Coordonnées de référence de l’organisation."><fieldset disabled={!admin}><div className="configurationFields">{organizationField('Nom de l’organisation', 'name')}{organizationField('Adresse e-mail', 'email', 'email')}{organizationField('Téléphone', 'phone', 'tel')}{organizationField('Adresse', 'address')}<label>Pays<Input value="République démocratique du Congo" readOnly /></label><label>Fuseau horaire<Select value={settings.organization.timezone} onChange={event => update('organization', { timezone: event.target.value })}><option value="Africa/Kinshasa">Kinshasa · UTC+1</option><option value="Africa/Lubumbashi">Lubumbashi · UTC+2</option></Select></label></div></fieldset><Notice>Ces coordonnées sont enregistrées comme référence dans les paramètres. Les documents clients portent la marque Orange Énergie.</Notice></Panel>}
          {section === 'access' && <>
            <Panel title="Rôles et responsabilités" icon={ShieldCheck}><div className="configurationTableScroll"><DataTable aria-label="Permissions des rôles"><thead><tr><th>Rôle</th><th>Périmètre des rapports</th><th>Responsabilités</th></tr></thead><tbody>{roleDescriptions.map(([name, scope, description]) => <tr key={name}><td><b>{name}</b></td><td>{scope}</td><td>{description}</td></tr>)}</tbody></DataTable></div></Panel>
            <Notice>Mise en service et Interventions figurent dans le menu de chaque rôle. Le changement de rôle du compte sert à la démonstration. L’invitation, la révocation et l’authentification des utilisateurs nécessitent un service d’identité connecté.</Notice>
          </>}
          {section === 'shops' && <>
            <Panel title={admin ? 'Réseau de shops' : 'Mon shop'} icon={Store} description="Annuaire de démonstration utilisé par les rapports."><div className="configurationTools"><label>Rechercher un shop<Input type="search" placeholder="Shop, ville, responsable…" value={query} onChange={event => setQuery(event.target.value)} /></label></div><FilterTabs label="Ville des shops" value={city} onChange={setCity} options={[{ value: 'Tous', label: 'Tous', count: scopeShops.length }, ...Array.from(new Set(scopeShops.map(shop => shop.city))).map(value => ({ value, label: value, count: scopeShops.filter(shop => shop.city === value).length }))]} /><div className="configurationTableScroll"><DataTable aria-label="Shops et équipes"><thead><tr><th>Shop / ville</th><th>Responsable</th><th>Équipe</th></tr></thead><tbody>{visibleShops.map(shop => <tr key={shop.id}><td><b>{shop.name}</b><small>{shop.city} · {shop.province}</small></td><td>{shop.manager}</td><td>{shop.commercials} commerciaux<small>{shop.technicians} techniciens</small></td></tr>)}</tbody></DataTable></div>{!visibleShops.length && <TableEmptyState icon={Store} title="Aucun shop trouvé" description="Modifiez la ville ou recherchez un autre shop." onReset={() => { setQuery(''); setCity('Tous') }} />}</Panel>
            {admin && <Panel title="Couverture terrain" icon={UsersRound} description="Techniciens de démonstration proposés dans les dossiers et tickets."><div className="configurationTeam">{fieldTeam.map(person => <article key={person.id}><b>{person.name}</b><span>{person.zones.join(' · ')}</span><small>{person.available ? 'Disponible' : 'Indisponible'}</small></article>)}</div></Panel>}
            <Notice>La gestion des rattachements et des disponibilités sera synchronisée avec le service d’équipes. Aucune invitation n’est envoyée depuis cet annuaire.</Notice>
          </>}
          {section === 'sizing' && <Panel title="Hypothèses de référence" icon={Calculator} description="Brouillon de politique technique · à intégrer au moteur de calcul."><fieldset disabled={!admin}><div className="configurationFields"><label>Autonomie cible (jours)<Input type="number" min={1} max={7} value={settings.sizing.autonomyDays} onChange={event => update('sizing', { autonomyDays: Number(event.target.value) })} /></label><label>Marge de sécurité (%)<Input type="number" min={0} max={50} value={settings.sizing.safetyMargin} onChange={event => update('sizing', { safetyMargin: Number(event.target.value) })} /></label></div></fieldset><Rules items={['Recenser les appareils, leur puissance et leurs heures d’utilisation.', 'Vérifier la capacité du kit et l’autonomie avant de finaliser la recommandation.', 'Utiliser les données techniques du catalogue et expliciter les hypothèses.']} /><Notice>Ces valeurs sont conservées comme brouillon ; elles ne modifient pas encore les calculs des dimensionnements.</Notice><Link className="configurationLink" to="/dimensionnements/nouveau">Ouvrir un dimensionnement<ArrowRight size={16} /></Link></Panel>}
          {section === 'quotes' && <Panel title="Conditions des documents" icon={FileText} description="Brouillon des conditions commerciales de référence."><fieldset disabled={!admin}><div className="configurationFields"><label>Validité proposée (jours)<Input type="number" min={1} max={365} value={settings.quotes.validityDays} onChange={event => update('quotes', { validityDays: Number(event.target.value) })} /></label><label className="configurationFull">Conditions par défaut<textarea rows={4} maxLength={2000} value={settings.quotes.terms} onChange={event => update('quotes', { terms: event.target.value })} /></label></div></fieldset><Rules items={['Document client sous la marque Orange Énergie.', 'Un devis accepté permet de créer un dossier de mise en service.', 'Le suivi commercial reste distinct de l’encaissement PAYGo.']} /><Notice>Le modèle de document n’est pas encore relié à ce brouillon. Vérifiez les conditions dans chaque devis avant son partage.</Notice><Link className="configurationLink" to="/devis">Gérer les devis<ArrowRight size={16} /></Link></Panel>}
          {section === 'commissioning' && <>
            <Panel title="Création des nouveaux dossiers" icon={ClipboardCheck} description="Ce réglage s’applique aux dossiers créés après l’enregistrement."><fieldset disabled={!admin}><Check checked={settings.commissioning.defaultHasBox} onChange={value => update('commissioning', { defaultHasBox: value })} label="Prévoir une box IoT par défaut" description="Le technicien peut confirmer la présence de la box dans chaque dossier. Son identifiant devient obligatoire si l’installation en est équipée." /></fieldset></Panel>
            <Panel title="Étapes et contrôles obligatoires" icon={ShieldCheck}><div className="configurationSteps">{commissioningStatuses.filter(status => status !== 'En attente').map((status, index) => <span key={status}><i>{index + 1}</i>{status}</span>)}</div><Rules items={['Un dossier unique par devis accepté ; installateur et date avant planification.', ...commissioningChecks.map(check => check.label), 'Coordonnées GPS valides et identifiant de box si équipée avant mise en service.', 'Validation explicite, pièces jointes et historique du dossier conservés.']} /><Link className="configurationLink" to="/mise-en-service">Gérer les mises en service<ArrowRight size={16} /></Link></Panel>
          </>}
          {section === 'monitoring' && <>
            <Panel title="Seuils de surveillance" icon={Radio} description="Brouillon pour le futur connecteur IoT · détection non connectée."><fieldset disabled={!admin}><div className="configurationFields"><label>Baisse de production (%)<Input type="number" min={1} max={100} value={settings.monitoring.productionDrop} onChange={event => update('monitoring', { productionDrop: Number(event.target.value) })} /></label><label>Hausse de consommation (%)<Input type="number" min={1} max={300} value={settings.monitoring.consumptionRise} onChange={event => update('monitoring', { consumptionRise: Number(event.target.value) })} /></label><label>Absence de données (heures)<Input type="number" min={1} max={168} value={settings.monitoring.silenceHours} onChange={event => update('monitoring', { silenceHours: Number(event.target.value) })} /></label><label>Déplacement à vérifier (mètres)<Input type="number" min={10} max={10000} value={settings.monitoring.movementMeters} onChange={event => update('monitoring', { movementMeters: Number(event.target.value) })} /></label></div></fieldset><Notice>Les anomalies actuelles sont des données de démonstration. Enregistrer ces seuils ne recalcule pas les alertes existantes et n’active aucune commande électrique à distance.</Notice></Panel>
            <Panel title="Lecture des alertes" icon={Info}><Rules items={['Séparer production, consommation, intégrité du kit et communication.', 'Distinguer mesure anormale, données indisponibles et données simulées.', 'Présenter le diagnostic comme une hypothèse à confirmer.', 'Ouvrir ou retrouver un ticket pour organiser la prise en charge.']} /><Link className="configurationLink" to="/installations">Consulter le parc solaire<ArrowRight size={16} /></Link></Panel>
          </>}
          {section === 'interventions' && <>
            <Panel title="Affectation des tickets" icon={Wrench} description="Appliqué à la création des tickets et aux propositions d’affectation."><fieldset disabled={!admin}><Check label="Affecter automatiquement à la création" description="Sélectionner le technicien compatible le moins chargé. Sinon, conserver le ticket dans la file À affecter." checked={settings.interventions.autoAssign} onChange={value => update('interventions', { autoAssign: value })} /><div className="configurationFields"><label>Capacité par technicien (tickets ouverts)<Input type="number" min={1} max={20} value={settings.interventions.maximumTickets} onChange={event => update('interventions', { maximumTickets: Number(event.target.value) })} /><small>Les tickets résolus ou clôturés ne comptent pas dans cette charge.</small></label></div></fieldset></Panel>
            <Panel title="Règles de prise en charge" icon={ShieldCheck}><Rules items={['Vérifier la zone, les compétences, la disponibilité et la charge du technicien.', 'Conserver un ticket unique par anomalie ouverte et installation.', 'Laisser les tickets sans technicien dans une file visible.', 'Documenter la cause confirmée et la solution avant résolution.', 'Vérifier la résolution avant clôture ; conserver les preuves et l’historique.']} /><Notice>Les tickets déjà affectés ne sont pas réassignés lorsque la capacité change.</Notice><Link className="configurationLink" to="/interventions">Gérer les interventions<ArrowRight size={16} /></Link></Panel>
          </>}
          {section === 'notifications' && <>
            <Panel title="Mes abonnements" icon={Bell} description="Préférences personnelles enregistrées pour le futur service de notifications.">{([
              ['quotes', 'Devis', 'Relance, acceptation et réponse du client.'], ['commissioning', 'Mise en service', 'Affectation, planification et validation attendue.'], ['monitoring', 'Parc solaire', 'Anomalie critique, absence de données et intégrité à vérifier.'], ['interventions', 'Interventions', 'Nouveau ticket, changement de responsable et clôture à valider.'],
            ] as const).map(([key, label, description]) => <Check key={key} label={label} description={description} checked={personal.notifications[key]} onChange={value => { setPersonal(previous => ({ ...previous, notifications: { ...previous.notifications, [key]: value } })); setFeedback('') }} />)}</Panel>
            <Notice>Le service de livraison n’est pas connecté. Ces abonnements sont conservés localement ; aucun e-mail, SMS ou message WhatsApp n’est envoyé. Les notifications devront respecter le périmètre du destinataire.</Notice>
          </>}
          {section === 'reports' && <>
            <Panel title="Périmètre des analyses" icon={ChartNoAxesCombined}><Rules items={admin ? ['Filtrer le réseau par province, ville et shop, puis croiser avec le responsable terrain.', 'Analyser les devis, mises en service, installations et interventions dans la même période.', 'Exporter la synthèse ou les données correspondant aux filtres sélectionnés.'] : ['Analyser les données de Shop Gombe et de son équipe.', 'Filtrer par période, responsable terrain, kit, priorité et incident.', 'Les autres shops et les filtres de réseau restent hors de votre périmètre.']} /><Link className="configurationLink" to="/rapports">Ouvrir les rapports<ArrowRight size={16} /></Link></Panel>
            <Notice>Les rapports indiquent les données de démonstration et les mesures indisponibles. Le parc représente un état actuel ; les périodes concernent la création des dossiers ou la détection des tickets. Les permissions devront également être appliquées par l’API lors de sa connexion.</Notice>
          </>}
          {section === 'account' && <>
            <Panel title="Mes coordonnées" icon={UserRound} description="Profil de démonstration local ; le nom du compte dans la barre latérale reste celui du simulateur."><div className="configurationFields"><label>Nom affiché<Input required value={personal.name} onChange={event => { setPersonal(previous => ({ ...previous, name: event.target.value })); setFeedback('') }} /></label><label>Adresse e-mail<Input required type="email" value={personal.email} onChange={event => { setPersonal(previous => ({ ...previous, email: event.target.value })); setFeedback('') }} /></label><label>Rôle<Input readOnly value={admin ? 'Administrateur' : 'Responsable de shop'} /></label></div></Panel>
            <Panel title="Authentification" icon={LockKeyhole}><p>Le mot de passe, l’authentification à deux facteurs et les sessions seront gérés par le service d’identité. Aucun fournisseur n’est connecté dans cette démonstration.</p></Panel>
          </>}
          {dirty && <div className="configurationSaveBar"><p>Enregistrez vos modifications avant de quitter les paramètres.</p><Button secondary type="button" onClick={() => { setSettings(readWorkspaceSettings()); setPersonal(readPersonalSettings(role)); setFeedback(''); setError('') }}>Annuler les modifications</Button></div>}
        </form>
      </div>
    </div>
  </section>
}

