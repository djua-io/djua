import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, CheckCircle2, ClipboardCheck, FileText, RefreshCw, SolarPanel, Wrench, type LucideIcon } from 'lucide-react'
import { getDashboardOverview, installationHasMissingData, type DashboardRecords } from '../../domain/dashboard'
import type { CommissioningRecord } from '../../domain/commissioning'
import { Badge, Card, type KpiTone } from '../../shared/ui'
import { installationRecords } from '../installations'
import { readCommissions, readTickets } from '../operations'
import { readQuotesForOverview } from '../quotes'
import { DashboardMetrics } from './DashboardMetrics'
import './dashboard.css'

function readDashboardRecords(): DashboardRecords {
  return { quotes: readQuotesForOverview(), commissions: readCommissions(), installations: installationRecords, tickets: readTickets() }
}
type FocusItem = { id: string; title: string; client: string; detail: string; status: string; tone: 'warning' | 'critical' | 'info'; to: string; action: string }

function DashboardArea({ title, subtitle, icon: Icon, tone, to, items, empty }: { title: string; subtitle: string; icon: LucideIcon; tone: KpiTone; to: string; items: FocusItem[]; empty: string }) {
  return <Card className="overviewArea" aria-label={`Priorités : ${title}`}>
    <div className="overviewAreaHeading"><span className={`overviewAreaIcon kpiCardIcon--${tone}`}><Icon size={20} aria-hidden="true" /></span><div><h2>{title}</h2><p>{subtitle}</p></div><Link to={to} aria-label={`Tout voir : ${title}`}>Tout voir<ArrowRight size={14} aria-hidden="true" /></Link></div>
    {items.length ? <ul className="overviewItems">{items.slice(0, 2).map(item => <li key={item.id}><Link to={item.to} className="overviewItem" aria-label={`${item.action} : ${item.client} (${item.id})`}>
      <span className="overviewItemContent"><strong>{item.title}</strong><span className="overviewItemIdentity">{item.client}<small>{item.id}</small></span><span className="overviewItemContext"><Badge text={item.status} className={`overviewBadge overviewBadge--${item.tone}`} /><small>{item.detail}</small></span></span><ArrowRight className="overviewItemArrow" size={17} aria-hidden="true" />
    </Link></li>)}</ul> : <div className="overviewQuiet"><CheckCircle2 size={23} aria-hidden="true" /><b>{empty}</b><p>Les prochaines actions apparaîtront ici.</p></div>}
  </Card>
}

const commissionActions: Partial<Record<CommissioningRecord['status'], string>> = { 'À planifier': 'Planifier l’installation', Planifiée: 'Préparer l’installation', 'En cours': 'Suivre les contrôles terrain', 'En attente': 'Débloquer le dossier', Installée: 'Terminer la mise en service', 'Mise en service': 'Valider la mise en service' }

export function DashboardPage({ readOnlyQuotes = false }: { readOnlyQuotes?: boolean }) {
  const [snapshot, setSnapshot] = useState(() => ({ records: readDashboardRecords(), updatedAt: new Date() }))
  const refresh = useCallback(() => setSnapshot({ records: readDashboardRecords(), updatedAt: new Date() }), [])
  useEffect(() => {
    const visible = () => { if (document.visibilityState === 'visible') refresh() }
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', refresh)
    document.addEventListener('visibilitychange', visible)
    return () => { window.removeEventListener('focus', refresh); window.removeEventListener('storage', refresh); document.removeEventListener('visibilitychange', visible) }
  }, [refresh])
  const overview = getDashboardOverview(snapshot.records)
  const quotes: FocusItem[] = overview.quotesToFollow.map(quote => ({ id: quote.id, title: quote.action, client: quote.client, detail: quote.actionCopy || 'Prochaine étape à traiter', status: quote.status, tone: quote.status === 'Expiré' || quote.status === 'Partagé' ? 'warning' : 'info', to: `/devis/${quote.id}`, action: readOnlyQuotes ? 'Consulter le devis' : 'Ouvrir le devis' }))
  const commissions: FocusItem[] = overview.commissionsOpen.map(record => ({ id: record.id, title: commissionActions[record.status] || 'Consulter le dossier', client: record.client, detail: record.status === 'En attente' ? record.holdReason : `${record.checks.length}/4 contrôles · ${record.zone}`, status: record.status, tone: record.status === 'En attente' || record.status === 'À planifier' ? 'warning' : 'info', to: `/mise-en-service?dossier=${encodeURIComponent(record.id)}`, action: 'Ouvrir le dossier de mise en service' }))
  const installations: FocusItem[] = overview.installationsToCheck.map(installation => {
    const missing = installationHasMissingData(installation)
    return { id: installation.id, title: missing ? 'Rétablir la communication' : installation.integrityNeedsCheck || installation.positionNeedsCheck ? 'Vérifier le kit et la position' : installation.production !== 'Normale' ? 'Vérifier la production' : 'Vérifier la consommation', client: installation.client, detail: missing ? installation.last : installation.integrityNeedsCheck ? `${installation.boxIntegrity} · ${installation.boxPosition}` : `${installation.production} en production · ${installation.consumption} en consommation`, status: missing ? 'Sans données' : installation.global, tone: missing ? 'warning' : installation.global === 'Critique' ? 'critical' : 'warning', to: `/installations/${installation.id}`, action: 'Consulter l’installation' }
  })
  const tickets: FocusItem[] = overview.ticketsToHandle.map(ticket => ({ id: ticket.ticketId, title: ticket.status === 'Résolu' ? 'Vérifier et clôturer la résolution' : ticket.problem, client: ticket.client, detail: ticket.status === 'Résolu' ? 'Clôture à valider' : !ticket.technicianId ? 'Technicien à affecter' : ticket.status, status: ticket.status === 'Résolu' ? 'Résolu' : ticket.priority, tone: ticket.status === 'Résolu' ? 'info' : ticket.priority === 'Critique' ? 'critical' : 'warning', to: `/interventions?ticket=${encodeURIComponent(ticket.ticketId)}`, action: 'Ouvrir le ticket d’intervention' }))
  const date = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Kinshasa' }).format(snapshot.updatedAt)
  const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kinshasa' }).format(snapshot.updatedAt)
  return <section className="workspacePage overviewDashboard">
    <div className="overviewHeading"><div><h1>Bonjour Chris</h1><p>Vos priorités commerciales et terrain, au même endroit.</p></div><div className="overviewDate"><CalendarDays size={17} aria-hidden="true" /><span>{date}<small>Kinshasa, RDC</small></span></div></div>
    <DashboardMetrics overview={overview} />
    <div className="overviewSectionHeading"><div><h2>À suivre en priorité</h2><p>Les prochaines actions sur vos quatre activités.</p></div><button type="button" onClick={refresh} aria-label="Actualiser la vue d’ensemble"><RefreshCw size={15} />Actualiser</button></div>
    <div className="overviewAreas">
      <DashboardArea title="Devis" subtitle={`${overview.quotesToFollow.length} à suivre · ${snapshot.records.quotes.length} au total`} icon={FileText} tone="orange" to="/devis" items={quotes} empty="Aucun devis à suivre" />
      <DashboardArea title="Mise en service" subtitle={`${overview.commissionsOpen.length} dossiers ouverts · ${overview.commissionsToValidate} à valider`} icon={ClipboardCheck} tone="blue" to="/mise-en-service" items={commissions} empty="Aucune mise en service en attente" />
      <DashboardArea title="Parc solaire" subtitle={`${overview.installationsToCheck.length} à vérifier · ${snapshot.records.installations.length} installations suivies`} icon={SolarPanel} tone="green" to="/installations" items={installations} empty="Aucune installation à vérifier" />
      <DashboardArea title="Interventions" subtitle={`${overview.ticketsOpen.length} ouvertes · ${overview.ticketsToClose.length} à clôturer`} icon={Wrench} tone="amber" to="/interventions" items={tickets} empty="Aucune intervention à traiter" />
    </div>
    <p className="overviewFootnote">Données de démonstration · Actualisé à {time}</p>
  </section>
}
