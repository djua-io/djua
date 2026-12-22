import { CommissionedInstallationPage } from '../CommissionedInstallationPage'
import { demoHeader, useDemoTelemetry } from '../useDemoTelemetry'
import { demoInstallation, findCommissionedInstallation } from '../commissioned-installations'
import { useNavigate, useParams } from 'react-router-dom'
import { Activity, Battery, CheckCircle2, ChevronDown, ChevronRight, CircleAlert, Clock3, House, Lightbulb, MapPin, Minus, PanelTop, PlugZap, Signal, Sun, UserRound, Wrench } from 'lucide-react'
import { getInstallationHeader } from '../../../domain/installations'
import { InstallationPeriodFilter, useInstallationPeriod } from '../InstallationPeriodFilter'
import { InstallationTabs } from '../InstallationTabs'
import './installation-integrity.css'

type IntegrityTone = 'complete' | 'warning' | 'critical' | 'unknown'
type IntegrityComponent = { icon: typeof Sun; label: string; expected: string; current: string; status: string; detail: string; tone: IntegrityTone }
type IntegrityCheck = { icon: typeof Sun; title: string; values: [string, string][]; tone?: IntegrityTone }

const baseComponents: IntegrityComponent[] = [
  { icon: Sun, label: 'Panneaux solaires', expected: 'Connecté', current: 'Connecté', status: 'Connecté', detail: 'Production normale (358 W)', tone: 'complete' },
  { icon: Battery, label: 'Batterie', expected: 'Connecté', current: 'Connecté', status: 'Connecté', detail: 'En charge (25,4 V)', tone: 'complete' },
  { icon: Activity, label: 'Onduleur', expected: 'Connecté', current: 'Connecté', status: 'Actif', detail: 'Fonctionnement normal (221 V en sortie)', tone: 'complete' },
  { icon: PlugZap, label: 'Sortie AC / charge', expected: 'Connecté', current: 'Connecté', status: 'Actif', detail: 'Alimentation des charges (774 W)', tone: 'complete' },
  { icon: MapPin, label: 'GPS', expected: 'Connecté', current: 'Connecté', status: 'OK', detail: 'Position reçue (il y a 2 min)', tone: 'complete' },
  { icon: Signal, label: 'GSM', expected: 'Connecté', current: 'Connecté', status: 'OK', detail: 'Communication active (signal 4G)', tone: 'complete' },
]
const baseChecks: IntegrityCheck[] = [
  { icon: Sun, title: 'Solaire', values: [['42,6 V', 'Tension'], ['8,4 A', 'Courant'], ['358 W', 'Puissance']] },
  { icon: Battery, title: 'Batterie', values: [['25,4 V', 'Tension'], ['3,2 A', 'Courant'], ['En charge', 'État']] },
  { icon: Activity, title: 'Sortie AC', values: [['221 V', 'Tension'], ['3,5 A', 'Courant'], ['774 W', 'Puissance']] },
  { icon: MapPin, title: 'GPS', values: [['Position reçue', 'Position'], ['il y a 2 min', 'Dernière donnée']] },
  { icon: Signal, title: 'GSM', values: [['4G (bon signal)', 'Communication']] },
]
const withComponentChanges = (changes: Record<string, Partial<IntegrityComponent>>) => baseComponents.map(component => ({ ...component, ...changes[component.label] }))
const withCheckChanges = (changes: Record<string, Partial<IntegrityCheck>>) => baseChecks.map(check => ({ ...check, ...changes[check.title] }))

type IntegrityState = {
  tone: IntegrityTone; client: string; site: string; location: string; lastData: string; kitValue: string; kitNote: string; connectedValue: string; connectedNote: string; verification: string; verificationNote: string; statusTitle: string; statusNote: string; global: string; simpleTitle: string; simpleNote: string; adviceTitle: string; adviceNote: string; footerTitle: string; footerNote: string; components: IntegrityComponent[]; checks: IntegrityCheck[]; banner?: string
}

const integrityStates: Record<string, IntegrityState> = {
  'INS-00482': { tone: 'complete', client: 'Jean Kabeya', site: 'Maison individuelle', location: 'Gombe, Kinshasa', lastData: 'il y a 2 min', kitValue: 'Complet', kitNote: 'Tous les composants présents et connectés', connectedValue: '6 / 6 connectés', connectedNote: '100 % des composants', verification: 'il y a 2 min', verificationNote: 'Vérification automatique', statusTitle: 'Aucun composant manquant', statusNote: 'L’installation est complète', global: 'En ligne', simpleTitle: 'Le kit est complet et fonctionne normalement', simpleNote: 'Tous les composants essentiels sont présents et connectés. L’installation communique correctement et ne présente pas d’anomalie sur son intégrité.', adviceTitle: 'L’installation est structurellement complète.', adviceNote: 'Tous les éléments requis du kit sont détectés et connectés. L’installation dispose de ses 6 composants essentiels et communique normalement.', footerTitle: 'Aucune anomalie détectée', footerNote: 'Aucune anomalie détectée sur l’intégrité du kit.', components: baseComponents, checks: baseChecks },
  'INS-00841': { tone: 'warning', client: 'Kivu Market SARL', site: 'Commerce', location: 'Gombe, Kinshasa', lastData: 'il y a 2 min', kitValue: 'Incomplet', kitNote: '1 composant manquant ou non connecté', connectedValue: '5 / 6 connectés', connectedNote: '83 % des composants', verification: 'il y a 2 min', verificationNote: 'Vérification automatique', statusTitle: '1 composant manquant', statusNote: 'L’installation n’est pas complète', global: 'À vérifier', simpleTitle: 'Un composant essentiel n’est pas détecté.', simpleNote: 'Le kit n’est pas complet. Un composant essentiel (Batterie) est manquant ou non connecté. Veuillez vérifier l’installation.', adviceTitle: 'Le kit n’est pas complet.', adviceNote: '1 composant essentiel est manquant ou hors ligne. L’installation ne peut pas fonctionner de manière optimale tant que tous les composants ne sont pas connectés.', footerTitle: '1 anomalie détectée', footerNote: 'Vérifiez les composants ci-dessus pour rétablir l’intégrité du kit.', components: withComponentChanges({ Batterie: { current: 'Non connecté', status: 'Non connecté', detail: 'Aucune communication (0 V)', tone: 'warning' } }), checks: withCheckChanges({ Batterie: { values: [['—', 'Tension'], ['—', 'Courant'], ['Absent', 'État']], tone: 'warning' } }) },
  'INS-00912': { tone: 'critical', client: 'Sarah Ilunga', site: 'Maison individuelle', location: 'Ngaliema, Kinshasa', lastData: 'il y a 2 h 15', kitValue: 'Dégradé', kitNote: '3 composants sur 6 connectés', connectedValue: '3 / 6 connectés', connectedNote: '50 % des composants', verification: 'il y a 2 h 15', verificationNote: 'Vérification automatique', statusTitle: '3 composants manquants / en erreur', statusNote: 'Une intervention est nécessaire', global: 'Critique', simpleTitle: 'Le kit n’est pas complet et nécessite une intervention.', simpleNote: 'Certains composants essentiels sont manquants ou non fonctionnels. Une intervention sur site est requise pour rétablir le fonctionnement du kit.', adviceTitle: 'L’installation présente plusieurs anomalies.', adviceNote: '3 composants requis sont en erreur ou non connectés. La batterie n’est pas détectée, la sortie AC est inactive et le module GSM est hors ligne.', footerTitle: 'Plusieurs anomalies détectées', footerNote: '3 composants sur 6 sont en erreur ou non connectés. Une intervention est nécessaire.', components: withComponentChanges({ Batterie: { current: 'Non détecté', status: 'Non détecté', detail: 'Aucune communication (0 V)', tone: 'critical' }, 'Sortie AC / charge': { current: 'Inactive', status: 'Inactive', detail: 'Aucune alimentation (0 W)', tone: 'critical' }, GSM: { current: 'Hors ligne', status: 'Hors ligne', detail: 'Pas de communication (depuis 2 h 15)', tone: 'critical' } }), checks: withCheckChanges({ Solaire: { values: [['42,1 V', 'Tension'], ['7,6 A', 'Courant'], ['312 W', 'Puissance']] }, Batterie: { values: [['0,0 V', 'Tension'], ['0,0 A', 'Courant'], ['Non détecté', 'État']], tone: 'critical' }, 'Sortie AC': { values: [['0 V', 'Tension'], ['0,0 A', 'Courant'], ['0 W', 'Puissance']], tone: 'critical' }, GSM: { values: [['Hors ligne', 'Communication']], tone: 'critical' } }) },
  'INS-01024': { tone: 'unknown', client: 'École La Source', site: 'École', location: 'Kintambo, Kinshasa', lastData: 'il y a plus de 24 h', kitValue: 'Vérification impossible', kitNote: 'Données insuffisantes pour confirmer l’état du kit', connectedValue: '4 / 6 vérifiables', connectedNote: '2 composants sans données', verification: 'il y a plus de 24 h', verificationNote: 'Aucune vérification récente', statusTitle: 'Données manquantes : 2 composants', statusNote: 'GPS, GSM', global: 'Données indisponibles', simpleTitle: 'Impossible de confirmer l’intégrité du kit pour le moment.', simpleNote: 'Certains composants ne transmettent pas de données. L’installation pourrait être correctement en fonctionnement, mais Djua ne reçoit pas suffisamment d’informations pour le confirmer.', adviceTitle: 'Le kit ne transmet pas actuellement toutes ses données.', adviceNote: 'Djua ne peut pas vérifier l’intégrité de l’installation car un ou plusieurs composants ne sont plus en communication (GPS, GSM).', footerTitle: 'Impossible de détecter des anomalies', footerNote: 'Djua ne dispose pas de suffisamment de données pour analyser l’intégrité du kit.', banner: 'Le kit ne transmet actuellement pas suffisamment de données. Djua ne peut pas confirmer l’intégrité de tous les composants.', components: withComponentChanges({ GPS: { current: '—', status: 'Inconnu', detail: 'Aucune donnée reçue', tone: 'unknown' }, GSM: { current: '—', status: 'Inconnu', detail: 'Aucune donnée reçue', tone: 'unknown' } }), checks: withCheckChanges({ GPS: { values: [['—', 'Position'], ['Aucune donnée', 'Dernière donnée']], tone: 'unknown' }, GSM: { values: [['—', 'Communication']], tone: 'unknown' } }) },
}

function liveIntegrity(feed: ReturnType<typeof useDemoTelemetry>): IntegrityState {
  const { summary, last, online, gps, voltage, current, battery, batteryCurrent, acVoltage, acCurrent, acPower } = feed
  const states = feed.components
  const rows = [
    { icon: Sun, label: 'Panneaux solaires', state: states.solar, detail: summary.production },
    { icon: Battery, label: 'Batterie', state: states.battery, detail: battery },
    { icon: Activity, label: 'Onduleur', state: states.inverter, detail: feed.inverterMeasured ? 'État mesuré' : '—' },
    { icon: PlugZap, label: 'Sortie AC / charge', state: states.ac, detail: [acVoltage, acPower].filter(v => v !== '—').join(' · ') || '—' },
    { icon: MapPin, label: 'GPS', state: states.gps, detail: gps ? 'Position reçue' : '—' },
    { icon: Signal, label: 'GSM', state: states.gsm, detail: '—' },
  ]
  const components: IntegrityComponent[] = rows.map(({ icon, label, state, detail }) => {
    const available = state === 'available'
    const unknown = state === 'unknown'
    return { icon, label, expected: label === 'GSM' && unknown ? '—' : 'Disponible',
      current: unknown ? 'Inconnu' : available ? 'Détecté' : 'Non détecté',
      status: unknown ? 'Non renseigné' : available ? 'Disponible' : 'Indisponible',
      detail: !online ? demoHeader(feed).connectionLabel : detail !== '—' ? detail :
        unknown ? 'Non renseigné par le boîtier' : available ? 'Signalé par le boîtier' : 'Aucune mesure disponible',
      tone: unknown ? 'unknown' : available ? 'complete' : 'warning' }
  })
  const monitored = rows.filter(row => row.label !== 'GSM' || row.state !== 'unknown')
  const count = monitored.filter(row => row.state === 'available').length
  const complete = count === monitored.length
  const status = feed.connecting ? 'Connexion…' : !online ? 'Hors ligne' : complete ? 'Disponible' : 'À vérifier'
  return {
    ...demoHeader(feed), tone: !online ? 'unknown' : complete ? 'complete' : 'warning',
    kitValue: status, kitNote: 'Selon les mesures du boîtier', connectedValue: count + ' / ' + monitored.length + ' disponibles',
    connectedNote: 'Disponibilité signalée par le boîtier', verification: last, verificationNote: 'Dernière transmission',
    statusTitle: status, statusNote: 'Contrôle des mesures disponibles', global: status,
    simpleTitle: 'État des capteurs', simpleNote: 'Une mesure indisponible ne permet pas de déterminer si un composant est débranché.',
    adviceTitle: 'Vérification du kit', adviceNote: 'Contrôlez sur place les composants sans mesure avant de conclure à une panne.',
    footerTitle: 'Diagnostic du boîtier', footerNote: 'Les tirets indiquent les mesures absentes ou invalides.',
    components, checks: [
      { icon: Sun, title: 'Solaire', values: [[voltage,'Tension'],[current,'Courant'],[summary.production,'Puissance']] },
      { icon: Battery, title: 'Batterie', values: [[battery,'Tension'],[batteryCurrent,'Courant']] },
      { icon: Activity, title: 'Sortie AC', values: [[acVoltage,'Tension'],[acCurrent,'Courant'],[acPower,'Puissance']] },
      { icon: MapPin, title: 'GPS', values: [[gps ? 'Reçue' : 'Indisponible','Position'],[gps ? last : '—','Dernière donnée']] },
      { icon: Signal, title: 'Communication', values: [[demoHeader(feed).connectionLabel,'Boîtier']] },
    ],
  }
}

export function InstallationIntegrityPage() {
  const { id = '' } = useParams()
  const record = findCommissionedInstallation(id)
  return record && record !== demoInstallation ? <CommissionedInstallationPage tab="integrity" /> : <ExistingInstallationIntegrityPage demo={record === demoInstallation} />
}

function ExistingInstallationIntegrityPage({ demo }: { demo: boolean }) {
  const navigate = useNavigate()
  const { id = 'INS-00482' } = useParams()
  const feed = useDemoTelemetry(demo)
  const state = demo ? liveIntegrity(feed) : integrityStates[id] ?? integrityStates['INS-00482']
  const header = demo ? demoHeader(feed) : getInstallationHeader(id)
  const { period, setPeriod } = useInstallationPeriod()
  const StateIcon = state.tone === 'complete' ? CheckCircle2 : state.tone === 'unknown' ? Minus : CircleAlert
  return <section className={`workspacePage installationIntegrityPage tone-${state.tone}`}>
    <header className="workspaceHeading installationIntegrityHeading"><div><span><h1>{header.client}</h1><b className={`installationIntegrityOnline is-${header.connection}`}><i />{header.connectionLabel}</b></span><p>{header.id}<em>•</em>{header.site}<em>•</em>{header.location}<em>•</em>Dernière donnée reçue : {header.lastData}</p></div><div className="installationIntegrityActions"><InstallationPeriodFilter period={period} onChange={setPeriod}/><button type="button" onClick={() => navigate('/interventions?installation=' + encodeURIComponent(header.id))}><Wrench size={16} />Créer une intervention</button></div></header>
    <InstallationTabs id={id} active="/integrite" className="installationIntegrityTabs" />
    {state.banner && <section className="installationIntegrityBanner"><CircleAlert size={24} /><span><b>Vérification partielle uniquement</b><small>{state.banner}</small></span><button type="button">En savoir plus <ChevronRight size={16} /></button></section>}
    <div className="installationIntegrityLayout"><div className="installationIntegrityMain" role="main"><section className="installationIntegrityMetrics" aria-label="État de l’intégrité du kit"><Metric icon={StateIcon} label="État du kit" value={state.kitValue} note={state.kitNote} tone={state.tone} /><Metric icon={PanelTop} label="Composants requis" value={state.connectedValue} note={state.connectedNote} tone={state.tone} /><Metric icon={Clock3} label="Dernière vérification" value={state.verification} note={state.verificationNote} tone={state.tone} /></section><section className="installationIntegrityComponents"><header><h2>État des composants requis</h2></header><div className="installationIntegrityTable" role="table" aria-label="État des composants requis"><div className="installationIntegrityTableHead" role="row"><span>Composant</span><span>État attendu</span><span>État actuel</span><span>Statut</span><span>Détails</span><span /></div>{state.components.map(({ icon: Icon, label, expected, current, status, detail, tone }) => <article role="row" className={`tone-${tone}`} key={label}><span><i><Icon size={19} /></i><b>{label}</b></span><span>{expected}</span><span>{current}</span><span><em><i />{status}</em></span><span>{detail}</span><button type="button" aria-label={`Voir les détails de ${label}`}><ChevronRight size={18} /></button></article>)}</div></section><section className="installationIntegrityTechnical"><header><h2>Vérifications techniques <small>Pour les techniciens</small></h2><button type="button">Voir plus de détails <ChevronDown size={16} /></button></header><div>{state.checks.map(({ icon: Icon, title, values, tone }) => <article className={tone ? `tone-${tone}` : ''} key={title}><i><Icon size={18} /></i><span><b>{title}</b><div>{values.map(([value, label]) => <strong key={label}>{value}<small>{label}</small></strong>)}</div></span></article>)}</div><footer><i><StateIcon size={23} /></i><span><b>{state.footerTitle}</b><small>{state.footerNote}</small></span></footer></section></div><aside className="installationIntegrityRail"><section className="installationIntegrityStatus"><i><StateIcon size={24} /></i><span><b>{state.statusTitle}</b><small>{state.statusNote}</small></span></section><section className="installationIntegritySummary"><h2>Résumé</h2><dl><dt><UserRound size={17} />Client</dt><dd>{header.client}</dd><dt><PanelTop size={17} />Installation</dt><dd>{header.id}</dd><dt><House size={17} />Type</dt><dd>{header.site}</dd><dt><MapPin size={17} />Localisation</dt><dd>{header.location}</dd><dt><Activity size={17} />Statut global</dt><dd><b><i />{state.global}</b></dd></dl></section><section className="installationIntegritySimple"><h2>Lecture simple</h2><div><i><StateIcon size={26} /></i><span><b>{state.simpleTitle}</b><small>{state.simpleNote}</small></span></div></section><section className="installationIntegrityAdvice"><i><Lightbulb size={26} /></i><span><h2>Interprétation Djua</h2><b>{state.adviceTitle}</b><p>{state.adviceNote}</p></span></section></aside></div>
  </section>
}

function Metric({ icon: Icon, label, value, note, tone }: { icon: typeof CheckCircle2; label: string; value: string; note: string; tone: IntegrityTone }) { return <article className={`tone-${tone}`}><i><Icon size={24} /></i><span><small>{label}</small><b>{value}</b><em>{note}</em></span></article> }
