import { DemoOverview } from './DemoOverview'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, ClipboardCheck, House, MapPin, Phone, Radio, ShieldCheck, UserRound, Wrench } from 'lucide-react'
import { DetailCard, DetailLayout, TableEmptyState } from '../../shared/ui'
import { workspaceActor } from '../access/workspace'
import { workspaceManager } from '../../domain/workspace-access'
import { InstallationStatusBadge } from './InstallationStatusBadge'
import { useDemoTelemetry } from './useDemoTelemetry'
import { demoInstallation, findCommissionedInstallation } from './commissioned-installations'
import { InstallationPeriodFilter, useInstallationPeriod } from './InstallationPeriodFilter'
import { InstallationTabs } from './InstallationTabs'
import './commissioned-installation.css'

const views = {
  overview: { label: 'Vue d’ensemble', path: '', title: 'Suivi de l’installation', emptyTitle: 'Aucune donnée reçue pour le moment', description: 'Nous n’avons pas encore reçu de données de production ou de consommation pour cette installation. Le suivi apparaîtra ici dès les premières transmissions.', icon: Radio },
  integrity: { label: 'Intégrité du kit', path: '/integrite', title: 'Intégrité du kit', emptyTitle: 'Aucune donnée d’intégrité reçue', description: 'Nous n’avons pas encore reçu les données des équipements. L’état des composants pourra être vérifié dès les premières transmissions.', icon: ShieldCheck },
  location: { label: 'Localisation', path: '/localisation', title: 'Localisation de l’installation', emptyTitle: 'Aucune position reçue pour le moment', description: 'Nous n’avons pas encore reçu de position GPS de cette installation. La position actuelle et le suivi du périmètre apparaîtront ici dès réception des données.', icon: MapPin },
} as const

export function CommissionedInstallationPage({ tab = 'overview' }: { tab?: keyof typeof views }) {
  const { id = '' } = useParams()
  const { period, setPeriod } = useInstallationPeriod()
  const record = findCommissionedInstallation(id)
  const demo = record === demoInstallation
  const feed = useDemoTelemetry(demo)
  const { summary, online, last, battery } = feed
  if (!record) return null
  if (demo && tab === 'overview') return <DemoOverview feed={feed} period={period} setPeriod={setPeriod} canCreate={workspaceManager(workspaceActor())}/>
  const view = views[tab]
  const dossierUrl = '/mise-en-service?dossier=' + record.commissioningId
  return <section className="workspacePage installationDetailPage commissionedInstallationPage">
    <div className="workspaceHeading installationDetailHead"><div><span><h1>{record.summary.client}</h1>{demo ? <InstallationStatusBadge text={feed.connecting ? "Connexion…" : online ? "Active" : "Hors ligne"} kind={feed.connecting ? "watch" : online ? "online" : "offline"} /> : <span className="commissionedWaiting">En attente de données</span>}</span><p>{id}<b>•</b>{record.summary.address}<b>•</b>Dernière donnée : {demo ? last : "aucune donnée reçue"}</p></div><div><InstallationPeriodFilter period={period} onChange={setPeriod} />{workspaceManager(workspaceActor()) && <Link className="button" to={'/interventions?installation=' + encodeURIComponent(id)}><Wrench size={16} />Créer une intervention</Link>}</div></div>
    <InstallationTabs id={id} active={view.path} />
    <DetailLayout sidebarLabel="Résumé et actions de l’installation" sidebar={<>
      <DetailCard title="Résumé installation"><dl className="detailFacts">
        <dt><UserRound size={16} />Client</dt><dd>{record.summary.client}</dd>
        <dt><House size={16} />Installation</dt><dd>{id}</dd>
        <dt><MapPin size={16} />Adresse</dt><dd>{record.summary.address}</dd>
        <dt><Radio size={16} />Box</dt><dd>{record.hasBox ? record.boxId : 'Sans box IoT'}</dd>
        <dt><ClipboardCheck size={16} />Mise en service</dt><dd>{record.commissioningId ? 'Validée' : 'Non renseignée'}</dd>
      </dl></DetailCard>
      <DetailCard title="Actions rapides"><div className="commissionedActions">{record.commissioningId && <Link to={dossierUrl}><ClipboardCheck size={17} />Voir le dossier de mise en service<ArrowRight size={16} /></Link>}{record.summary.phone && <a href={'tel:' + record.summary.phone.replace(/[^\d+]/g, '')}><Phone size={17} />Contacter le client<ArrowRight size={16} /></a>}</div></DetailCard>
    </>}>
      <DetailCard title={view.title} className="commissionedMonitoring">{demo ? (
        <dl className="detailFacts">
          {tab !== 'location' && <><dt>Batterie</dt><dd>{battery}</dd><dt>Intégrité</dt><dd>{summary.boxIntegrity}</dd></>}
          {tab !== 'integrity' && <><dt>Position</dt><dd>{summary.boxPosition}</dd></>}
          <dt>Communication</dt><dd>{feed.connecting ? 'Connexion…' : online ? 'Active' : 'Hors ligne'}</dd>
          <dt>Dernière donnée</dt><dd>{last}</dd>
        </dl>
      ) : <TableEmptyState title={view.emptyTitle} description={view.description} icon={view.icon} />}</DetailCard>
    </DetailLayout>
  </section>
}
