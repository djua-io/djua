import { useCallback, useEffect, useMemo, useState } from 'react'
import { Info, RefreshCw, Save } from 'lucide-react'
import { calculateReportMetrics, emptyReportFilters, filterReportRows, reportBreakdown, reportModuleLabels, reportOverviewMetricIds, reportTimeline, ticketIsOpen, type ReportFilters, type ReportModule, type ReportRow } from '../../domain/reports'
import { BarChart, Button, Card, ChartViewSwitch, DonutChart, ExportMenu, FilterPopover, FilterTabs, Input, Select, type ChartView } from '../../shared/ui'
import { browserStorage } from '../../shared/lib/browser-storage'
import { subscribeToKits } from '../kits/data'
import { readFieldTeam, technicianName } from '../operations'
import { readKitReportRows, readReportRows } from './reports-data'
import { authorizedReportShops, emptyReportTerritory, filterReportShops, filterReportTerritory, reportPermissions, type ReportRole, type ReportTerritoryFilters } from '../../domain/report-access'
import {readWorkspaceSettings} from '../settings/data'
import { reportPrincipal } from './report-directory'
import { ReportScope, ReportTerritoryComparison } from './ReportScope'
import { ReportMetricCards, reportModulePresentation as moduleUI } from './ReportMetricCards'
import { ReportActivityKpis } from './ReportActivityKpis'
import { formatReportMetric } from './report-format'
import './reports.css'

const modules = Object.keys(reportModuleLabels) as ReportModule[]
const overviewMetricIds = [...reportOverviewMetricIds, 'kits-sold']
const dateLabel = (value: string) => value ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value + 'T12:00:00')) : 'Instantané actuel'
const owner = technicianName
type ReportTab = 'overview' | ReportModule | 'custom'
type Template = { name: string; modules: ReportModule[]; metricIds: string[] }
const templateKey = 'djua-report-templates-v1'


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
    Soldée: '#08AF67', 'Solde à régler': '#D58A00', Annulée: '#8898AF',
  }
  const palette = ['#5486CA', '#8067C5', '#38B9A4', '#DD6E94', '#F7AC16', '#F68A24']
  const noun = rows.every(row => row.module === 'kits') ? 'ventes' : rows.every(row => row.module === 'installations') ? 'installations' : rows.every(row => row.module === 'interventions') ? 'tickets' : rows.every(row => row.module === 'quotes') ? 'devis' : 'dossiers'
  return <Card className="analyticsCard"><header className="analyticsCardHeading"><div><h2>{title}</h2><p>{description}</p></div><ChartViewSwitch value={view} onChange={setView} label={title} /></header>{data.length ? <Chart label={title} totalLabel={noun} items={data.map(item => ({ label: categoryNames[item.label] || item.label, value: item.count, color: colors[item.label] || palette[[...item.label].reduce((sum, character) => sum + character.charCodeAt(0), 0) % palette.length] }))} /> : <p className="analyticsNoData">Aucune donnée dans ce périmètre.</p>}</Card>
}
function ActivityChart({ rows }: { rows: ReportRow[] }) {
  const [view, setView] = useState<ChartView>(() => readWorkspaceSettings().reports.chart === 'pie' ? 'pie' : 'bar')
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>(() => readWorkspaceSettings().reports.granularity as 'day'|'week'|'month')
  const all = reportTimeline(rows, granularity), data = all.slice(-12)
  const series = modules.filter(module => module !== 'installations' && rows.some(row => row.module === module))
  const max = Math.max(1, ...data.flatMap(item => series.map(module => item.counts[module])))
  return <Card className="analyticsCard"><header className="analyticsCardHeading"><div><h2>Activité enregistrée</h2><p>Volumes par date d’enregistrement.</p></div><div className="analyticsChartTools"><ChartViewSwitch value={view} onChange={setView} label="Activité enregistrée" barLabel="Colonnes" /><Select aria-label="Regrouper l’activité" value={granularity} onChange={event => setGranularity(event.target.value as typeof granularity)}><option value="month">Par mois</option><option value="week">Par semaine</option><option value="day">Par jour</option></Select></div></header>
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
  const principal = useMemo(reportPrincipal, [])
  const permissions = reportPermissions(principal)
  const modules = permissions.modules
  const [snapshot, setSource] = useState(readReportRows)
  const [kitSnapshot, setKitSnapshot] = useState<ReportRow[] | null>(null)
  const [kitError, setKitError] = useState(false)
  const [kitRefresh, setKitRefresh] = useState(0)
  const showKits = modules.includes('kits')
  const [territory, setTerritory] = useState<ReportTerritoryFilters>(emptyReportTerritory)
  const { organization, directory } = readWorkspaceSettings()
  const scopedShops = authorizedReportShops(directory.shops, principal)
  const fieldTeam = readFieldTeam()
  const source = filterReportTerritory([...snapshot, ...(kitSnapshot ?? [])], territory)
  const templateStoreKey = templateKey + ':' + principal.organizationId + ':' + principal.userId + ':' + role
  const refresh = useCallback(() => setSource(readReportRows()), [])
  useEffect(() => { const timer = window.setInterval(refresh, 60000); window.addEventListener('focus', refresh); window.addEventListener('storage', refresh); return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); window.removeEventListener('storage', refresh) } }, [refresh])
  useEffect(() => {
    if (!showKits) return
    let active = true
    let request = 0
    const load = async () => {
      const current = ++request
      try {
        const next = await readKitReportRows(principal)
        if (active && current === request) { setKitSnapshot(next); setKitError(false) }
      } catch {
        if (active && current === request) { setKitSnapshot(null); setKitError(true) }
      }
    }
    const unsubscribe = subscribeToKits(load)
    void load()
    return () => { active = false; unsubscribe() }
  }, [principal, showKits, kitRefresh])
  const [tab, setTab] = useState<ReportTab>('overview')
  const [filters, setFilters] = useState<ReportFilters>(() => { const period = readWorkspaceSettings().reports.period; if (period === 'all') return emptyReportFilters; const end = new Date(), start = new Date(end); if (period === 'year') start.setMonth(0,1); else start.setDate(start.getDate() - (period === '30' ? 29 : 89)); return { ...emptyReportFilters, start: start.toLocaleDateString('en-CA'), end: end.toLocaleDateString('en-CA') } })
  const [exportMode, setExportMode] = useState(() => readWorkspaceSettings().reports.exportMode)
  const [customModules, setCustomModules] = useState<ReportModule[]>(modules)
  const [customMetrics, setCustomMetrics] = useState(overviewMetricIds)
  const [templates, setTemplates] = useState<Template[]>(() => browserStorage.get(templateStoreKey, []))
  const [templateName, setTemplateName] = useState('')
  const [notice, setNotice] = useState('')
  const update = <K extends keyof ReportFilters>(key: K, value: ReportFilters[K]) => { setFilters(current => ({ ...current, [key]: value })) }
  const chooseTab = (value: ReportTab) => {
    setTab(value)
    setFilters(current => ({ ...current, status: '', ...((tab === 'kits' || value === 'kits') && { technician: '', priority: '', category: '', kit: '' }) }))
  }
  const reset = () => { setTerritory(emptyReportTerritory); setFilters(emptyReportFilters) }
  const selectedModules = tab === 'overview' ? modules : tab === 'custom' ? customModules : [tab]
  const invalidRange = !!filters.start && !!filters.end && filters.start > filters.end
  const rows = useMemo(() => invalidRange ? [] : filterReportRows(source, filters, selectedModules), [source, filters, selectedModules, invalidRange])
  const kitDataPending = selectedModules.includes('kits') && kitSnapshot === null
  const allMetrics = calculateReportMetrics(rows)
  const metrics = kitDataPending ? allMetrics.filter(metric => metric.module !== 'kits') : allMetrics
  const selectedMetrics = tab === 'overview' ? metrics.filter(metric => overviewMetricIds.includes(metric.id) && modules.includes(metric.module)) : tab === 'custom' ? metrics.filter(metric => customMetrics.includes(metric.id) && customModules.includes(metric.module)) : metrics.filter(metric => metric.module === tab)
  const cardMetrics = tab === 'overview' ? selectedMetrics.map(metric => metric.id === 'commissioning-total'
    ? { ...metric, label: reportModuleLabels.commissioning }
    : metric) : selectedMetrics
  const comparisonMetrics = tab === 'overview' ? metrics.filter(metric => modules.includes(metric.module) && (overviewMetricIds.includes(metric.id) || metric.id === 'interventions-open')) : selectedMetrics
  const beforeStatus = filterReportRows(source, { ...filters, status: '' }, selectedModules)
  const statuses = [...new Set(beforeStatus.map(row => row.status))].sort((a, b) => a.localeCompare(b, 'fr'))
  const zones = [...new Set(source.map(row => row.zone))].sort((a, b) => a.localeCompare(b, 'fr'))
  const kitNames = [...new Set(source.filter(row => selectedModules.includes(row.module)).flatMap(row => row.kit ? [row.kit] : []))].sort((a, b) => a.localeCompare(b, 'fr'))
  const periodLabel = filters.start || filters.end ? `${filters.start ? dateLabel(filters.start) : 'Début'} – ${filters.end ? dateLabel(filters.end) : 'Aujourd’hui'}` : 'Toutes les dates'
  const matchingShops = filterReportShops(scopedShops, territory)
  const selectedShops = matchingShops.map(shop => shop.name).join(', ')
  const territoryLabel = permissions.network
    ? [territory.province, territory.city, territory.shopIds.length ? selectedShops : ''].filter(Boolean).join(' · ') || organization.name
    : [selectedShops || 'Aucun shop rattaché', role === 'technician' ? 'Mes affectations terrain' : role === 'sales' ? 'Mon portefeuille' : ''].filter(Boolean).join(' · ')
  const scopeLabel = `${periodLabel} · ${territoryLabel} · ${filters.zone || 'Toutes les zones autorisées'}`
  const metadata = [['Accès', role], ['Périmètre autorisé', territoryLabel], ['Période', periodLabel], ['Zone', filters.zone || 'Toutes les zones'], ['Responsable', filters.technician ? owner(filters.technician === 'unassigned' ? '' : filters.technician) : permissions.team ? 'Tous dans le périmètre' : role === 'technician' ? owner(principal.technicianId || '') : 'Mon portefeuille'], ['Statut', filters.status || 'Tous'], ['Recherche', filters.search || 'Aucune'], ['Priorité', filters.priority || 'Toutes'], ['Incident', filters.category || 'Tous'], ['Kit', filters.kit || 'Tous'], ['Source', 'Données de démonstration · statuts actuels'], ['Parc solaire', 'Instantané actuel, hors filtre de dates']]
  const exportRows = exportMode === 'summary' ? [...metadata.map(([label, value]) => ['Périmètre', label, value, '']), ...selectedMetrics.map(metric => [reportModuleLabels[metric.module], metric.label, formatReportMetric(metric), metric.detail])] : rows.map(row => [row.id, reportModuleLabels[row.module], row.client, row.province || 'Non renseignée', row.city || 'Non renseignée', row.shopName || 'Non rattaché', row.zone, row.status, row.technicianId ? owner(row.technicianId) : ['commissioning', 'interventions'].includes(row.module) ? 'Non affecté' : 'Non renseigné', dateLabel(row.date), row.detail,
    ...(selectedModules.includes('kits') ? row.kitSale ? [row.kitSale.quantity, row.kitSale.value / 100, row.kitSale.paid / 100, row.kitSale.balance / 100].map(String) : ['', '', '', ''] : []),
  ])
  const exportColumns = exportMode === 'summary' ? ['Activité', 'Indicateur', 'Valeur', 'Définition'] : [
    'Référence', 'Activité', 'Client', 'Province', 'Ville', 'Shop', 'Zone', 'Statut', 'Responsable', 'Date d’enregistrement', 'Détail',
    ...(selectedModules.includes('kits') ? ['Quantité de kits', 'Valeur de la vente (USD)', 'Montant encaissé (USD)', 'Solde (USD)'] : []),
  ]
  const saveTemplate = () => {
    if (!templateName.trim() || !customModules.length || !selectedMetrics.length) return
    const next = [...templates.filter(item => item.name !== templateName.trim()), { name: templateName.trim(), modules: customModules, metricIds: customMetrics }]
    try { browserStorage.set(templateStoreKey, next); setTemplates(next); setNotice('Modèle enregistré sur cet appareil.') } catch { setNotice('Impossible d’enregistrer le modèle sur cet appareil.') }
  }
  return <section className="workspacePage analyticsPage">
    <header className="analyticsHeading"><div><h1>Rapports</h1><p>Du devis à la résolution : mesurez vos activités commerciales et terrain.</p></div><div className="analyticsActions"><Button secondary aria-label="Actualiser les rapports" onClick={() => { refresh(); setKitRefresh(current => current + 1) }}><RefreshCw size={16} /></Button><Select aria-label="Contenu de l’export" value={exportMode} onChange={event => setExportMode(event.target.value)}><option value="summary">Exporter la synthèse</option><option value="details">Exporter les dossiers</option></Select><ExportMenu title={`Rapport Djúa · ${scopeLabel}${exportMode === 'details' ? ' · ' + (filters.status || 'Tous statuts') : ''}`} fileName={`rapport-djua-${tab}-${exportMode}`} columns={exportColumns} rows={kitDataPending ? [] : exportRows} /></div></header>
    <FilterTabs label="Vues du rapport" value={tab} onChange={chooseTab} options={[{ value: 'overview' as ReportTab, label: 'Vue d’ensemble' }, ...modules.map(module => ({ value: module as ReportTab, label: reportModuleLabels[module] })), { value: 'custom' as ReportTab, label: 'Personnalisé' }]} />
    {kitDataPending && (kitError ? <p className="analyticsError" role="alert">Impossible de charger les ventes de kits. Actualisez les rapports pour réessayer.</p> : <p className="analyticsContext" role="status">Chargement des ventes de kits…</p>)}
    {tab !== 'custom' && <>
      <div className="analyticsContext"><Info size={15} /><p>{scopeLabel}. {tab === 'kits' ? 'La période sélectionne la date de vente. Les soldes et versements reflètent leur état actuel.' : 'Les statuts reflètent leur état actuel. Le parc reste un instantané actuel.'}</p></div>
      {tab === 'overview' || tab === 'kits' ? cardMetrics.length > 0 && <ReportMetricCards metrics={cardMetrics} /> : <ReportActivityKpis module={tab} rows={rows} />}
    </>}
    <ReportScope principal={principal} organization={organization.name} shops={scopedShops} value={territory} dates={filters} onDateChange={update} invalidRange={invalidRange}
      onChange={value => { setTerritory(value); setFilters(current => ({ ...current, zone: '', technician: '' })) }} actions={<>
      <FilterPopover title="Filtrer les rapports"
      value={{ zone: filters.zone, technician: filters.technician, priority: filters.priority, category: filters.category, kit: filters.kit, search: filters.search, status: filters.status }}
      defaults={{ zone: '', technician: '', priority: '', category: '', kit: '', search: '', status: '' }}
      activeCount={Object.entries(filters).filter(([key, value]) => key !== 'start' && key !== 'end' && value).length}
      onApply={draft => setFilters(current => ({ ...current, ...draft }))}
      note={tab === 'kits' ? 'La période s’applique à la date de vente.' : 'La période s’applique aux dates d’enregistrement. Le parc solaire présente son état actuel.'}>
      {(draft, setDraft) => <>
        <label>Rechercher<Input aria-label="Rechercher dans le rapport" placeholder="Référence, client, problème…" value={draft.search} onChange={event => { const search = event.target.value; setDraft(current => ({ ...current, search })) }} /></label>
        <label>Statut<Select aria-label="Statut du rapport" value={draft.status} onChange={event => { const status = event.target.value; setDraft(current => ({ ...current, status })) }}><option value="">Tous les statuts</option>{[...new Set([...statuses, ...(draft.status ? [draft.status] : [])])].map(status => <option key={status}>{status}</option>)}</Select></label>
        <label>Zone<Select aria-label="Zone du rapport" value={draft.zone} onChange={event => { const zone = event.target.value; setDraft(current => ({ ...current, zone })) }}><option value="">Toutes les zones autorisées</option>{zones.map(zone => <option key={zone}>{zone}</option>)}</Select></label>
        {tab !== 'kits' && <>
        {permissions.team && <label>Responsable terrain<Select value={draft.technician} onChange={event => setDraft(current => ({ ...current, technician: event.target.value }))}><option value="">Tous les responsables</option><option value="unassigned">Non affecté</option>{fieldTeam.filter(person => source.some(row => row.technicianId === person.id)).map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</Select></label>}
        <label>Priorité des tickets<Select value={draft.priority} onChange={event => setDraft(current => ({ ...current, priority: event.target.value }))}><option value="">Toutes les priorités</option>{['Critique', 'Haute', 'Normale'].map(value => <option key={value}>{value}</option>)}</Select></label>
        <label>Type d’incident<Select value={draft.category} onChange={event => setDraft(current => ({ ...current, category: event.target.value }))}><option value="">Tous les incidents</option><option value="production">Production</option><option value="consumption">Consommation</option><option value="communication">Communication</option><option value="integrity">Intégrité du kit</option></Select></label>
        </>}
        {(kitNames.length > 0 || draft.kit) && <label>{tab === 'kits' ? 'Kit vendu' : 'Kit'}<Select value={draft.kit} onChange={event => setDraft(current => ({ ...current, kit: event.target.value }))}><option value="">Tous les kits</option>{[...new Set([...kitNames, ...(draft.kit ? [draft.kit] : [])])].map(value => <option key={value}>{value}</option>)}</Select></label>}
      </>}
    </FilterPopover>{(Object.values(filters).some(Boolean) || territory.province || territory.city || territory.shopIds.length > 0) && <Button secondary onClick={reset}>Effacer les critères</Button>}
    </>} />
    {tab === 'custom' && <Card className="analyticsCustom"><header><h2>Composer un rapport</h2><p>Choisissez les activités et indicateurs. L’aperçu et les exports suivent votre sélection.</p></header><fieldset><legend>Activités</legend>{modules.map(module => <label key={module}><Input type="checkbox" checked={customModules.includes(module)} onChange={() => { setCustomModules(current => current.includes(module) ? current.filter(value => value !== module) : [...current, module]) }} />{reportModuleLabels[module]}</label>)}</fieldset><div className="analyticsMetricChoices">{modules.filter(module => customModules.includes(module)).map(module => <fieldset key={module}><legend>{reportModuleLabels[module]}</legend>{metrics.filter(metric => metric.module === module).map(metric => <label key={metric.id}><Input type="checkbox" checked={customMetrics.includes(metric.id)} onChange={() => setCustomMetrics(current => current.includes(metric.id) ? current.filter(value => value !== metric.id) : [...current, metric.id])} />{metric.label}</label>)}</fieldset>)}</div><footer><Input aria-label="Nom du modèle" placeholder="Nom du modèle…" value={templateName} onChange={event => setTemplateName(event.target.value)} maxLength={80} /><Button secondary disabled={!templateName.trim() || !selectedMetrics.length} onClick={saveTemplate}><Save size={15} />Enregistrer le modèle</Button>{templates.length > 0 && <Select aria-label="Charger un modèle" value="" onChange={event => { const template = templates.find(item => item.name === event.target.value); if (template) { setCustomModules(template.modules.filter(module => modules.includes(module))); setCustomMetrics(template.metricIds); setTemplateName(template.name); setNotice('Modèle chargé. Les choix sont appliqués dans votre périmètre autorisé.') } }}><option value="">Charger un modèle…</option>{templates.map(item => <option key={item.name}>{item.name}</option>)}</Select>}</footer>{notice && <p role="status">{notice}</p>}</Card>}
    {permissions.network && <ReportTerritoryComparison rows={rows} shops={invalidRange ? [] : matchingShops} metrics={comparisonMetrics} onReset={reset} />}
    {tab === 'overview' && <div className="analyticsGrid">{modules.map(module => <Breakdown key={module} title={reportModuleLabels[module]} description="Répartition par statut actuel" rows={rows.filter(row => row.module === module)} />)}</div>}
    {tab !== 'overview' && tab !== 'custom' && <div className="analyticsGrid"><Breakdown title="Répartition par statut" description="Part de chaque étape dans le périmètre." rows={rows} /><Breakdown title={tab === 'interventions' ? 'Problèmes détectés' : 'Répartition géographique'} description={tab === 'interventions' ? 'Catégories des tickets détectés.' : 'Dossiers par zone renseignée.'} rows={rows} group={tab === 'interventions' ? 'category' : 'zone'} /></div>}
    <div className="analyticsGrid">{tab !== 'installations' && <ActivityChart rows={rows} />}{(tab === 'overview' || tab === 'commissioning' || tab === 'interventions' || tab === 'custom') && <Workload rows={rows} />}{tab === 'installations' && <Card className="analyticsCard analyticsQuality"><header><h2>Qualité des données du parc</h2><p>Évitez de confondre absence de données et défaut confirmé.</p></header><p><b>{rows.filter(row => row.connection === 'online').length}</b> box connectées · <b>{rows.filter(row => row.connection === 'offline').length}</b> déconnectées.</p><p><b>{rows.filter(row => row.missingData).length}</b> installation(s) sans données récentes. Une box peut être hors ligne tout en conservant une dernière mesure récente.</p><p><b>{rows.filter(row => row.productionIssue).length}</b> avec production inhabituelle et <b>{rows.filter(row => row.consumptionIssue).length}</b> avec consommation inhabituelle.</p><p>Les cumuls kWh, l’état de batterie et la disponibilité historique nécessitent des séries IoT horodatées.</p></Card>}</div>
    <Card className="analyticsLimits"><Info size={20} /><div><h2>Couverture des indicateurs MVP</h2><p>Les taux utilisent les dossiers filtrés et leur état actuel. Le délai de résolution utilise uniquement les événements « Statut : Résolu » horodatés. Les valeurs « Non mesuré » indiquent un historique absent ou un dénominateur nul.</p><p>À instrumenter : délai de détection, pertinence des alertes, délai d’affectation, coût par incident et historique énergétique. Aucun gain ni objectif chiffré n’est déduit de données manquantes.</p>{tab === 'quotes' && <p>Les volumes de dimensionnements, les configurations recommandées et les produits vendus nécessitent un historique de dimensionnements relié aux devis.</p>}</div></Card>
  </section>
}
