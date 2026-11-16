import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, CalendarDays, ClipboardCheck, FileText, Info, MapPin, RefreshCw, Save, Search, SolarPanel, Wrench, type LucideIcon } from 'lucide-react'
import { calculateReportMetrics, emptyReportFilters, filterReportRows, reportBreakdown, reportModuleLabels, reportTimeline, ticketIsOpen, type ReportFilters, type ReportMetric, type ReportModule, type ReportRow } from '../../domain/reports'
import { Badge, BarChart, Button, Card, ChartViewSwitch, DataTable, DonutChart, ExportMenu, FilterPopover, FilterTabs, Input, KpiCard, KpiGrid, Select, TableEmptyState, type ChartView, type KpiTone } from '../../shared/ui'
import { browserStorage } from '../../shared/lib/browser-storage'
import { fieldTeam } from '../operations'
import { readReportRows } from './reports-data'
import { authorizeReportRows, authorizedReportShops, emptyReportTerritory, filterReportTerritory, reportPermissions, type ReportRole, type ReportTerritoryFilters } from '../../domain/report-access'
import {readWorkspaceSettings} from '../settings/data'
import {shopDirectory} from '../settings/directory'
import { demoReportPrincipal } from './report-directory'
import { ReportScope, ReportTerritoryComparison } from './ReportScope'
import './reports.css'

const modules: ReportModule[] = ['quotes', 'commissioning', 'installations', 'interventions']
const moduleUI: Record<ReportModule, { icon: LucideIcon; tone: KpiTone; route: string; color: string }> = {
  quotes: { icon: FileText, tone: 'orange', route: '/devis', color: '#FF5A00' }, commissioning: { icon: ClipboardCheck, tone: 'blue', route: '/mise-en-service', color: '#2478E8' }, installations: { icon: SolarPanel, tone: 'green', route: '/installations', color: '#00A65A' }, interventions: { icon: Wrench, tone: 'amber', route: '/interventions', color: '#D58A00' },
}
const overviewIds = ['quotes-total', 'commissioning-total', 'installations-total', 'interventions-total']
const number = (value: number) => value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const metricValue = (metric: ReportMetric) => metric.value === null ? 'Non mesuré' : number(metric.value) + ({ number: '', percent: ' %', usd: ' $', hours: ' h' }[metric.unit])
const dateLabel = (value: string) => value ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value + 'T12:00:00')) : 'Instantané actuel'
const owner = (id: string) => fieldTeam.find(person => person.id === id)?.name || (id ? 'Responsable inconnu' : 'Non affecté')
const recordRoute = (row: ReportRow) => row.module === 'commissioning' ? `/mise-en-service?dossier=${encodeURIComponent(row.id)}` : row.module === 'interventions' ? `/interventions?ticket=${encodeURIComponent(row.id)}` : `${moduleUI[row.module].route}/${encodeURIComponent(row.id)}`
type ReportTab = 'overview' | ReportModule | 'custom'
type Template = { name: string; modules: ReportModule[]; metricIds: string[] }
const templateKey = 'djua-report-templates-v1'

function Metrics({ metrics }: { metrics: ReportMetric[] }) {
  return <KpiGrid label="Indicateurs du rapport">{metrics.map(metric => <KpiCard key={metric.id} icon={moduleUI[metric.module].icon} tone={moduleUI[metric.module].tone} label={metric.label} value={metricValue(metric)} description={metric.detail} />)}</KpiGrid>
}
function Breakdown({ title, description, rows, group = 'status' }: { title: string; description: string; rows: ReportRow[]; group?: 'status' | 'zone' | 'priority' | 'category' }) {
  const [view, setView] = useState<ChartView>(() => readWorkspaceSettings().reports.chart === 'pie' ? 'pie' : 'bar')
  const Chart = view === 'pie' ? DonutChart : BarChart
  const data = reportBreakdown(rows, group)
  const categoryNames: Record<string, string> = { production: 'Production', consumption: 'Consommation', integrity: 'Intégrité du kit', communication: 'Communication' }
  const colors: Record<string, string> = {
    'En bon état': '#08AF67', Terminée: '#08AF67', 'En retard': '#D58A00', Accepté: '#08AF67', Clôturé: '#08AF67', Résolu: '#38B9A4',
    'À surveiller': '#F7AC16', 'À vérifier': '#F68A24', 'En attente': '#F7AC16', 'À planifier': '#F6BC50', Critique: '#F44246', Refusé: '#F44246',
    'Sans données': '#B8C3D6', Brouillon: '#B8C3D6', Expiré: '#8898AF', Nouveau: '#A7B6CD',
    Partagé: '#3A83E9', Finalisé: '#8067C5', Planifiée: '#8067C5', 'En cours': '#3A83E9', Installée: '#38B9A4', 'Mise en service': '#16A085', Affecté: '#5486CA', 'En attente de contact': '#E8935C', 'Intervention planifiée': '#8067C5',
    Gombe: '#FF8240', Kinshasa: '#5486CA', Kintambo: '#8067C5', Limete: '#38B9A4', Lingwala: '#F7AC16', Ngaliema: '#DD6E94',
    production: '#F7AC16', consumption: '#5486CA', integrity: '#F44246', communication: '#B8C3D6', Haute: '#F7AC16', Normale: '#08AF67',
  }
  const palette = ['#5486CA', '#8067C5', '#38B9A4', '#DD6E94', '#F7AC16', '#F68A24']
  const noun = rows.every(row => row.module === 'installations') ? 'installations' : rows.every(row => row.module === 'interventions') ? 'tickets' : rows.every(row => row.module === 'quotes') ? 'devis' : 'dossiers'
  return <Card className="analyticsCard"><header className="analyticsCardHeading"><div><h2>{title}</h2><p>{description}</p></div><ChartViewSwitch value={view} onChange={setView} label={title} /></header>{data.length ? <Chart label={title} totalLabel={noun} items={data.map(item => ({ label: categoryNames[item.label] || item.label, value: item.count, color: colors[item.label] || palette[[...item.label].reduce((sum, character) => sum + character.charCodeAt(0), 0) % palette.length] }))} /> : <p className="analyticsNoData">Aucune donnée dans ce périmètre.</p>}</Card>
}
function ActivityChart({ rows }: { rows: ReportRow[] }) {
  const [view, setView] = useState<ChartView>(() => readWorkspaceSettings().reports.chart === 'pie' ? 'pie' : 'bar')
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>(() => readWorkspaceSettings().reports.granularity as 'day'|'week'|'month')
  const all = reportTimeline(rows, granularity), data = all.slice(-12)
  const series = modules.filter(module => module !== 'installations' && rows.some(row => row.module === module))
  const max = Math.max(1, ...data.flatMap(item => series.map(module => item.counts[module])))
  return <Card className="analyticsCard"><header className="analyticsCardHeading"><div><h2>Activité enregistrée</h2><p>Création des devis et dossiers, détection des tickets.</p></div><div className="analyticsChartTools"><ChartViewSwitch value={view} onChange={setView} label="Activité enregistrée" barLabel="Colonnes" /><Select aria-label="Regrouper l’activité" value={granularity} onChange={event => setGranularity(event.target.value as typeof granularity)}><option value="month">Par mois</option><option value="week">Par semaine</option><option value="day">Par jour</option></Select></div></header>
    {data.length ? view === 'pie' ? <><DonutChart label="Répartition des enregistrements affichés" totalLabel="enregistrements" items={series.map(module => ({ label: reportModuleLabels[module], value: data.reduce((sum, item) => sum + item.counts[module], 0), color: moduleUI[module].color }))} /><p className="analyticsFinePrint">Volumes cumulés sur les {data.length} périodes affichées. Chaque création ou détection compte un enregistrement.</p></> : <><div className="analyticsChart" role="img" aria-label={`Activité par ${granularity === 'month' ? 'mois' : granularity === 'week' ? 'semaine' : 'jour'}. ${data.map(item => `${item.date} : ${series.map(module => `${item.counts[module]} ${reportModuleLabels[module]}`).join(', ')}`).join('. ')}`}>
      {data.map(item => <div className="analyticsChartGroup" key={item.date}><div>{series.map(module => <span key={module} title={`${item.date} · ${reportModuleLabels[module]} : ${item.counts[module]}`} style={{ height: `${item.counts[module] / max * 100}%`, background: moduleUI[module].color }}><b>{item.counts[module] || ''}</b></span>)}</div><small>{granularity === 'month' ? new Intl.DateTimeFormat('fr-FR', { month: 'short', year: '2-digit' }).format(new Date(item.date + '-01T12:00:00')) : item.date.slice(8) + '/' + item.date.slice(5, 7)}</small></div>)}
    </div><div className="analyticsLegend">{series.map(module => <span key={module}><i style={{ background: moduleUI[module].color }} />{reportModuleLabels[module]}</span>)}</div><p className="analyticsFinePrint">{all.length > 12 ? 'Les 12 dernières périodes avec activité sont affichées. ' : ''}Périodes sans enregistrement omises. Le parc est présenté séparément en instantané.</p></> : <p className="analyticsNoData">Aucun enregistrement daté dans ce périmètre.</p>}
  </Card>
}
function Workload({ rows }: { rows: ReportRow[] }) {
  const active = rows.filter(row => row.module === 'commissioning' ? row.status !== 'Terminée' : ticketIsOpen(row))
  const ids = [...new Set(active.map(row => row.technicianId))]
  return <Card className="analyticsCard"><header><h2>Charge des équipes terrain</h2><p>Dossiers et tickets ouverts dans le périmètre sélectionné.</p></header>{ids.length ? <div className="analyticsWorkload"><div><span>Responsable</span><span>Mise en service</span><span>Interventions</span></div>{ids.sort((a, b) => a.localeCompare(b)).map(id => <div key={id}><b>{owner(id)}</b><span>{active.filter(row => row.technicianId === id && row.module === 'commissioning').length}</span><span>{active.filter(row => row.technicianId === id && row.module === 'interventions').length}</span></div>)}</div> : <p className="analyticsNoData">Aucune charge terrain ouverte.</p>}<p className="analyticsFinePrint">Les compétences et la disponibilité sont vérifiées lors de l’affectation d’un ticket.</p></Card>
}

export function ReportsPage({ role }: { role: ReportRole }) {
  const principal = useMemo(() => demoReportPrincipal(role), [role])
  const permissions = reportPermissions(principal)
  const modules = permissions.modules
  const [snapshot, setSource] = useState(() => readReportRows(principal))
  const [territory, setTerritory] = useState<ReportTerritoryFilters>(emptyReportTerritory)
  const scopedShops = authorizedReportShops(shopDirectory, principal)
  const source = filterReportTerritory(authorizeReportRows(snapshot, principal), permissions.network ? territory : emptyReportTerritory)
  const templateStoreKey = templateKey + ':' + principal.organizationId + ':' + principal.userId + ':' + role
  const refresh = useCallback(() => setSource(readReportRows(principal)), [principal])
  useEffect(() => { const timer = window.setInterval(refresh, 60000); window.addEventListener('focus', refresh); window.addEventListener('storage', refresh); return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); window.removeEventListener('storage', refresh) } }, [refresh])
  const [tab, setTab] = useState<ReportTab>('overview')
  const [filters, setFilters] = useState<ReportFilters>(() => { const period = readWorkspaceSettings().reports.period; if (period === 'all') return emptyReportFilters; const end = new Date(), start = new Date(end); if (period === 'year') start.setMonth(0,1); else start.setDate(start.getDate() - (period === '30' ? 29 : 89)); return { ...emptyReportFilters, start: start.toLocaleDateString('en-CA'), end: end.toLocaleDateString('en-CA') } })
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [period, setPeriod] = useState(() => readWorkspaceSettings().reports.period)
  const [page, setPage] = useState(1)
  const [exportMode, setExportMode] = useState(() => readWorkspaceSettings().reports.exportMode)
  const [customModules, setCustomModules] = useState<ReportModule[]>(modules)
  const [customMetrics, setCustomMetrics] = useState(overviewIds)
  const [templates, setTemplates] = useState<Template[]>(() => browserStorage.get(templateStoreKey, []))
  const [templateName, setTemplateName] = useState('')
  const [notice, setNotice] = useState('')
  const update = <K extends keyof ReportFilters>(key: K, value: ReportFilters[K]) => { setFilters(current => ({ ...current, [key]: value })); setPage(1) }
  const chooseTab = (value: ReportTab) => { setTab(value); update('status', '') }
  const reset = () => { setTerritory(emptyReportTerritory); setFilters(emptyReportFilters); setPeriod('all'); setPage(1); if (tab === 'custom') setCustomModules(modules) }
  const choosePeriod = (value: string) => {
    if (value === 'custom') { setFiltersOpen(true); return }
    setPeriod(value); setPage(1)
    const today = new Date(), end = today.toLocaleDateString('en-CA'), start = new Date(today)
    if (value === 'year') start.setMonth(0, 1); else start.setDate(start.getDate() - (value === '30' ? 29 : 89))
    setFilters(current => ({ ...current, start: value === 'all' ? '' : start.toLocaleDateString('en-CA'), end: value === 'all' ? '' : end }))
  }
  const selectedModules = tab === 'overview' ? modules : tab === 'custom' ? customModules : [tab]
  const invalidRange = !!filters.start && !!filters.end && filters.start > filters.end
  const rows = useMemo(() => invalidRange ? [] : filterReportRows(source, filters, selectedModules), [source, filters, selectedModules, invalidRange])
  const metrics = calculateReportMetrics(rows)
  const selectedMetrics = tab === 'overview' ? metrics.filter(metric => overviewIds.includes(metric.id) && modules.includes(metric.module)) : tab === 'custom' ? metrics.filter(metric => customMetrics.includes(metric.id) && customModules.includes(metric.module)) : metrics.filter(metric => metric.module === tab)
  const beforeStatus = filterReportRows(source, { ...filters, status: '' }, selectedModules)
  const statuses = [...new Set(beforeStatus.map(row => row.status))].sort((a, b) => a.localeCompare(b, 'fr'))
  const zones = [...new Set(source.map(row => row.zone))].sort((a, b) => a.localeCompare(b, 'fr'))
  const periodLabel = filters.start || filters.end ? `${filters.start ? dateLabel(filters.start) : 'Début'} – ${filters.end ? dateLabel(filters.end) : 'Aujourd’hui'}` : 'Toutes les dates'
  const territoryLabel = permissions.network ? [territory.province, territory.city, ...(territory.shopIds.length ? scopedShops.filter(shop => territory.shopIds.includes(shop.id)).map(shop => shop.name) : [])].filter(Boolean).join(' · ') || 'Réseau Orange RDC' : role === 'technician' ? 'Mes affectations terrain' : scopedShops.map(shop => shop.name).join(', ') + (role === 'sales' ? ' · Mon portefeuille' : '')
  const scopeLabel = `${periodLabel} · ${territoryLabel} · ${filters.zone || 'Toutes les zones autorisées'}`
  const metadata = [['Accès', role], ['Périmètre autorisé', territoryLabel], ['Période', periodLabel], ['Zone', filters.zone || 'Toutes les zones'], ['Responsable', filters.technician ? owner(filters.technician === 'unassigned' ? '' : filters.technician) : permissions.team ? 'Tous dans le périmètre' : role === 'technician' ? owner(principal.technicianId || '') : 'Mon portefeuille'], ['Statut', filters.status || 'Tous'], ['Recherche', filters.search || 'Aucune'], ['Priorité', filters.priority || 'Toutes'], ['Incident', filters.category || 'Tous'], ['Kit', filters.kit || 'Tous'], ['Source', 'Données de démonstration · statuts actuels'], ['Parc solaire', 'Instantané actuel, hors filtre de dates']]
  const exportRows = exportMode === 'summary' ? [...metadata.map(([label, value]) => ['Périmètre', label, value, '']), ...selectedMetrics.map(metric => [reportModuleLabels[metric.module], metric.label, metricValue(metric), metric.detail])] : rows.map(row => [row.id, reportModuleLabels[row.module], row.client, row.province || 'Non renseignée', row.city || 'Non renseignée', row.shopName || 'Non rattaché', row.zone, row.status, row.technicianId ? owner(row.technicianId) : ['commissioning', 'interventions'].includes(row.module) ? 'Non affecté' : 'Non renseigné', dateLabel(row.date), row.detail])
  const pageCount = Math.max(1, Math.ceil(rows.length / 8)), currentPage = Math.min(page, pageCount)
  const saveTemplate = () => {
    if (!templateName.trim() || !customModules.length || !selectedMetrics.length) return
    const next = [...templates.filter(item => item.name !== templateName.trim()), { name: templateName.trim(), modules: customModules, metricIds: customMetrics }]
    try { browserStorage.set(templateStoreKey, next); setTemplates(next); setNotice('Modèle enregistré sur cet appareil.') } catch { setNotice('Impossible d’enregistrer le modèle sur cet appareil.') }
  }
  return <section className="workspacePage analyticsPage">
    <header className="analyticsHeading"><div><h1>Rapports</h1><p>Du devis à la résolution : mesurez vos activités commerciales et terrain.</p></div><div className="analyticsActions"><Button secondary aria-label="Actualiser les rapports" onClick={refresh}><RefreshCw size={16} /></Button><Select aria-label="Contenu de l’export" value={exportMode} onChange={event => setExportMode(event.target.value)}><option value="summary">Exporter la synthèse</option><option value="details">Exporter les dossiers</option></Select><ExportMenu title={`Rapport Djúa · ${scopeLabel}${exportMode === 'details' ? ' · ' + (filters.status || 'Tous statuts') : ''}`} fileName={`rapport-djua-${tab}-${exportMode}`} columns={exportMode === 'summary' ? ['Activité', 'Indicateur', 'Valeur', 'Définition'] : ['Référence', 'Activité', 'Client', 'Province', 'Ville', 'Shop', 'Zone', 'Statut', 'Responsable', 'Date de création / détection', 'Détail']} rows={exportRows} /></div></header>
    <ReportScope principal={principal} shops={scopedShops} value={territory} onChange={value => { setTerritory(value); update('zone', ''); update('technician', '') }} />
    <div className="analyticsScope"><label><CalendarDays size={16} /><Select aria-label="Période du rapport" value={period} onChange={event => choosePeriod(event.target.value)}><option value="all">Toutes les dates</option><option value="30">30 derniers jours</option><option value="90">90 derniers jours</option><option value="year">Cette année</option><option value="custom">Période personnalisée</option></Select></label><label><MapPin size={16} /><Select aria-label="Zone du rapport" value={filters.zone} onChange={event => update('zone', event.target.value)}><option value="">Toutes les zones autorisées</option>{zones.map(zone => <option key={zone}>{zone}</option>)}</Select></label><FilterPopover title="Filtrer les rapports" open={filtersOpen} onOpenChange={setFiltersOpen}
      value={{ start: filters.start, end: filters.end, technician: filters.technician, priority: filters.priority, category: filters.category, kit: filters.kit }}
      defaults={{ start: '', end: '', technician: '', priority: '', category: '', kit: '' }}
      activeCount={[filters.start, filters.end, filters.technician, filters.priority, filters.category, filters.kit].filter(Boolean).length}
      onApply={draft => { setFilters(current => ({ ...current, ...draft })); setPage(1); if (draft.start !== filters.start || draft.end !== filters.end) setPeriod(draft.start || draft.end ? 'custom' : 'all') }}
      note={<>Dates de création des devis et dossiers, ou de détection des tickets. {permissions.team && 'Le responsable concerne les activités terrain. '}Priorité et incident concernent les tickets, le kit concerne la mise en service.</>}>
      {(draft, setDraft) => <>
        <label>Du<Input type="date" aria-label="Début de période" max={draft.end || undefined} value={draft.start} onInput={event => { const start = event.currentTarget.value; setDraft(current => ({ ...current, start })) }} /></label>
        <label>Au<Input type="date" aria-label="Fin de période" min={draft.start || undefined} value={draft.end} onInput={event => { const end = event.currentTarget.value; setDraft(current => ({ ...current, end })) }} /></label>
        {permissions.team && <label>Responsable terrain<Select value={draft.technician} onChange={event => setDraft(current => ({ ...current, technician: event.target.value }))}><option value="">Tous les responsables</option><option value="unassigned">Non affecté</option>{fieldTeam.filter(person => source.some(row => row.technicianId === person.id)).map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</Select></label>}
        <label>Priorité des tickets<Select value={draft.priority} onChange={event => setDraft(current => ({ ...current, priority: event.target.value }))}><option value="">Toutes les priorités</option>{['Critique', 'Haute', 'Normale'].map(value => <option key={value}>{value}</option>)}</Select></label>
        <label>Type d’incident<Select value={draft.category} onChange={event => setDraft(current => ({ ...current, category: event.target.value }))}><option value="">Tous les incidents</option><option value="production">Production</option><option value="consumption">Consommation</option><option value="communication">Communication</option><option value="integrity">Intégrité du kit</option></Select></label>
        <label>Kit à installer<Select value={draft.kit} onChange={event => setDraft(current => ({ ...current, kit: event.target.value }))}><option value="">Tous les kits</option>{[...new Set(source.flatMap(row => row.kit ? [row.kit] : []))].map(value => <option key={value}>{value}</option>)}</Select></label>
      </>}
    </FilterPopover>{(Object.values(filters).some(Boolean) || territory.province || territory.city || territory.shopIds.length > 0) && <Button secondary onClick={reset}>Effacer les critères</Button>}<span className="analyticsSource"><i />Données de démonstration</span></div>
    {invalidRange && <p className="analyticsError" role="alert">La date de fin doit être postérieure ou égale à la date de début.</p>}
    <FilterTabs label="Vues du rapport" value={tab} onChange={chooseTab} options={[{ value: 'overview' as ReportTab, label: 'Vue d’ensemble' }, ...modules.map(module => ({ value: module as ReportTab, label: reportModuleLabels[module] })), { value: 'custom' as ReportTab, label: 'Personnalisé' }]} />
    <div className="analyticsContext"><Info size={15} /><p>{scopeLabel}. Statuts actuels des dossiers créés / tickets détectés sur la période. Le parc reste un instantané actuel.</p></div>
    {tab === 'custom' && <Card className="analyticsCustom"><header><h2>Composer un rapport</h2><p>Choisissez les activités et indicateurs. L’aperçu et les exports suivent votre sélection.</p></header><fieldset><legend>Activités</legend>{modules.map(module => <label key={module}><Input type="checkbox" checked={customModules.includes(module)} onChange={() => { setCustomModules(current => current.includes(module) ? current.filter(value => value !== module) : [...current, module]); setPage(1) }} />{reportModuleLabels[module]}</label>)}</fieldset><div className="analyticsMetricChoices">{modules.filter(module => customModules.includes(module)).map(module => <fieldset key={module}><legend>{reportModuleLabels[module]}</legend>{metrics.filter(metric => metric.module === module).map(metric => <label key={metric.id}><Input type="checkbox" checked={customMetrics.includes(metric.id)} onChange={() => setCustomMetrics(current => current.includes(metric.id) ? current.filter(value => value !== metric.id) : [...current, metric.id])} />{metric.label}</label>)}</fieldset>)}</div><footer><Input aria-label="Nom du modèle" placeholder="Nom du modèle…" value={templateName} onChange={event => setTemplateName(event.target.value)} maxLength={80} /><Button secondary disabled={!templateName.trim() || !selectedMetrics.length} onClick={saveTemplate}><Save size={15} />Enregistrer le modèle</Button>{templates.length > 0 && <Select aria-label="Charger un modèle" value="" onChange={event => { const template = templates.find(item => item.name === event.target.value); if (template) { setCustomModules(template.modules.filter(module => modules.includes(module))); setCustomMetrics(template.metricIds); setTemplateName(template.name); setPage(1); setNotice('Modèle chargé. Les choix sont appliqués dans votre périmètre autorisé.') } }}><option value="">Charger un modèle…</option>{templates.map(item => <option key={item.name}>{item.name}</option>)}</Select>}</footer>{notice && <p role="status">{notice}</p>}</Card>}
    {selectedMetrics.length > 0 ? <Metrics metrics={selectedMetrics} /> : <p className="analyticsNoData">Sélectionnez au moins un indicateur pour afficher la synthèse.</p>}
    {permissions.network && <ReportTerritoryComparison rows={rows} onReset={reset} />}
    {tab === 'overview' && <div className="analyticsGrid">{modules.map(module => <Breakdown key={module} title={reportModuleLabels[module]} description="Répartition par statut actuel" rows={rows.filter(row => row.module === module)} />)}</div>}
    {tab !== 'overview' && tab !== 'custom' && <div className="analyticsGrid"><Breakdown title="Répartition par statut" description="Part de chaque étape dans le périmètre." rows={rows} /><Breakdown title={tab === 'interventions' ? 'Problèmes détectés' : 'Répartition géographique'} description={tab === 'interventions' ? 'Catégories des tickets détectés.' : 'Dossiers par zone renseignée.'} rows={rows} group={tab === 'interventions' ? 'category' : 'zone'} /></div>}
    <div className="analyticsGrid">{tab !== 'installations' && <ActivityChart rows={rows} />}{(tab === 'overview' || tab === 'commissioning' || tab === 'interventions' || tab === 'custom') && <Workload rows={rows} />}{tab === 'installations' && <Card className="analyticsCard analyticsQuality"><header><h2>Qualité des données du parc</h2><p>Évitez de confondre absence de données et défaut confirmé.</p></header><p><b>{rows.filter(row => row.connection === 'online').length}</b> box connectées · <b>{rows.filter(row => row.connection === 'offline').length}</b> déconnectées.</p><p><b>{rows.filter(row => row.missingData).length}</b> installation(s) sans données récentes. Une box peut être hors ligne tout en conservant une dernière mesure récente.</p><p><b>{rows.filter(row => row.productionIssue).length}</b> avec production inhabituelle et <b>{rows.filter(row => row.consumptionIssue).length}</b> avec consommation inhabituelle.</p><p>Les cumuls kWh, l’état de batterie et la disponibilité historique nécessitent des séries IoT horodatées.</p></Card>}</div>
    <Card className="analyticsList"><header className="analyticsListHeading"><div><h2>Données du rapport <span>({rows.length})</span></h2><p>Ouvrez un dossier pour consulter sa source et son historique.</p></div><div><label className="analyticsSearch"><Search size={16} /><Input aria-label="Rechercher dans le rapport" placeholder="Référence, client, problème…" value={filters.search} onChange={event => update('search', event.target.value)} /></label><Select aria-label="Statut du rapport" value={filters.status} onChange={event => update('status', event.target.value)}><option value="">Tous les statuts</option>{[...new Set([...statuses, ...(filters.status ? [filters.status] : [])])].map(status => <option key={status}>{status}</option>)}</Select></div></header>
      <FilterTabs label="Activités dans les données du rapport" value={tab === 'overview' || tab === 'custom' ? 'all' : tab} onChange={value => chooseTab(value === 'all' ? 'overview' : value as ReportModule)} options={[{ value: 'all', label: 'Toutes', count: filterReportRows(source, { ...filters, status: '' }, tab === 'custom' ? customModules : modules).length }, ...modules.filter(module => tab !== 'custom' || customModules.includes(module)).map(module => ({ value: module, label: reportModuleLabels[module], count: filterReportRows(source, { ...filters, status: '' }, [module]).length }))]} />
      <div className="analyticsTableScroll"><DataTable className="analyticsTable" aria-label="Dossiers inclus dans le rapport"><thead><tr><th>Référence / Client</th><th>Activité</th><th>Zone</th><th>Statut</th><th>Responsable</th><th>Création / Détection</th></tr></thead><tbody>{rows.slice((currentPage - 1) * 8, currentPage * 8).map(row => <tr key={`${row.module}-${row.id}`}><td><Link to={recordRoute(row)}>{row.id}<ArrowRight size={13} /></Link><b>{row.client}</b><small>{row.detail}</small>{row.amount !== undefined && <small>{number(row.amount)} $</small>}</td><td>{reportModuleLabels[row.module]}</td><td>{row.zone}<small>{row.shopName || 'Shop non rattaché'} · {row.city || 'Ville non renseignée'}</small></td><td><Badge className={`analyticsBadge ${['Critique', 'En retard', 'En attente', 'Sans données'].includes(row.status) ? 'analyticsBadge--warning' : ''}`} text={row.status} />{row.priority && <small>Priorité {row.priority.toLowerCase()}</small>}</td><td>{['commissioning', 'interventions'].includes(row.module) ? owner(row.technicianId) : '—'}</td><td>{dateLabel(row.date)}</td></tr>)}</tbody></DataTable></div>
      {!rows.length && <TableEmptyState title="Aucune donnée trouvée" description="Modifiez la période, la zone ou les filtres pour retrouver vos dossiers." icon={BarChart3} onReset={reset} />}
      <footer className="analyticsPagination"><span>{rows.length ? `${(currentPage - 1) * 8 + 1}–${Math.min(currentPage * 8, rows.length)} sur ${rows.length} dossiers` : 'Aucun dossier'}</span><div><Button secondary disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Page précédente">Précédent</Button><span>{currentPage} / {pageCount}</span><Button secondary disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} aria-label="Page suivante">Suivant</Button></div></footer>
    </Card>
    <Card className="analyticsLimits"><Info size={20} /><div><h2>Couverture des indicateurs MVP</h2><p>Les taux utilisent les dossiers filtrés et leur état actuel. Le délai de résolution utilise uniquement les événements « Statut : Résolu » horodatés. Les valeurs « Non mesuré » indiquent un historique absent ou un dénominateur nul.</p><p>À instrumenter : délai de détection, pertinence des alertes, délai d’affectation, coût par incident et historique énergétique. Aucun gain ni objectif chiffré n’est déduit de données manquantes.</p>{tab === 'quotes' && <p>Les volumes de dimensionnements, les configurations recommandées et les produits vendus nécessitent un historique de dimensionnements relié aux devis.</p>}</div></Card>
  </section>
}
