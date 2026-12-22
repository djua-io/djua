import { demoBoxId } from '../../domain/demo-telemetry'
import { ChevronLeft, ChevronRight, Search, SolarPanel } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import type { InstallationSummary } from '../../domain/installations'
import { defaultInstallationFilters, type InstallationListFilters } from '../../domain/installation-filters'
import { activatableRow, ExportMenu, FilterTabs, PhoneLink, TableEmptyState, type FilterTab } from '../../shared/ui'
import { InstallationStatusBadge } from './InstallationStatusBadge'
import { ActiveInstallationFilters, InstallationFilters } from './InstallationFilters'
import './installation-list.css'

type InstallationListTableProps = {
  installations: InstallationSummary[]
  allInstallations: InstallationSummary[]
  status: 'all' | InstallationSummary['status']
  onStatusChange: (status: 'all' | InstallationSummary['status']) => void
  total: number
  query: string
  onQueryChange: (query: string) => void
  filters: InstallationListFilters
  onFiltersChange: (filters: InstallationListFilters) => void
  onResetScope: () => void
}

export function InstallationListTable({ installations, allInstallations, status, onStatusChange, total, query, onQueryChange, filters, onFiltersChange, onResetScope }: InstallationListTableProps) {
  const navigate = useNavigate()
  const statusTabs: FilterTab<typeof status>[] = [
    {value:'all',label:'Toutes',count:allInstallations.length},
    {value:'normal',label:'En bon état',count:allInstallations.filter(item=>item.status==='normal').length},
    {value:'watch',label:'À surveiller',count:allInstallations.filter(item=>item.status==='watch').length},
    {value:'critical',label:'Critiques',count:allInstallations.filter(item=>item.status==='critical').length},
  ]
  return <section className="parcInstallationsPanel">
    <header>
      <h2>Toutes les installations <span>({total.toLocaleString('fr-FR')})</span></h2>
      <div className="installationListTools">
        <label className="installationListSearch"><Search size={16} /><input aria-label="Rechercher une installation" value={query} onChange={event => onQueryChange(event.target.value)} placeholder="Rechercher une installation…" /></label>
        <InstallationFilters filters={filters} onChange={onFiltersChange} />
        <ExportMenu title="Liste des installations" fileName="liste-des-installations" columns={['Installation', 'Adresse', 'Client', 'Téléphone', 'Production', 'Consommation', 'Intégrité', 'Dernière donnée']} rows={installations.map(item => [item.id, item.address, item.client, item.phone ?? '', item.production, item.consumption, item.boxIntegrity + ' · ' + item.boxPosition, item.last])} />
      </div>
    </header>
    <FilterTabs label="État des installations" options={statusTabs} value={status} onChange={onStatusChange}/>
    <ActiveInstallationFilters filters={filters} onChange={onFiltersChange} />
    <div className="installationListScroll">
      <table className="installationListTable" aria-label="Toutes les installations">
        <colgroup><col className="installationIdentityColumn" /><col className="installationClientColumn" /><col className="installationProductionColumn" /><col className="installationConsumptionColumn" /><col className="installationIntegrityColumn" /><col className="installationLastDataColumn" /></colgroup>
        <thead><tr><th scope="col">Installation</th><th scope="col">Client</th><th scope="col">Production</th><th scope="col">Consommation</th><th scope="col">Intégrité</th><th scope="col">Dernière donnée</th></tr></thead>
        <tbody>{installations.map(item => {
          const demo = item.id === demoBoxId
          const powerBadge = (value: string) => value === '—' ? 'offline' : value.includes('partielle') ? 'watch' : 'normal'
          const needsCheck = item.positionNeedsCheck || item.integrityNeedsCheck
          const path = '/installations/' + encodeURIComponent(item.id)
          return <tr key={item.id} aria-label={`Ouvrir ${item.id} · ${item.client}`} {...activatableRow(() => navigate(path))}>
            <td><Link className="installationListIdentity" to={path}><b>{item.id}</b><small>{item.address}</small></Link></td>
            <td><div className="installationListClient"><b>{item.client}</b>{item.phone ? <PhoneLink phone={item.phone} /> : <small>Téléphone non renseigné</small>}</div></td>
            <td><InstallationStatusBadge text={item.production} kind={demo ? powerBadge(item.production) : item.production === 'Apprentissage' ? 'offline' : item.production === 'Normale' ? 'normal' : item.production === 'Plus élevée' ? 'high' : 'low'} /></td>
            <td><InstallationStatusBadge text={item.consumption} kind={demo ? powerBadge(item.consumption) : item.consumption === 'Apprentissage' ? 'offline' : item.consumption === 'Normale' ? 'normal' : item.consumption === 'Plus faible' ? 'low' : 'high'} /></td>
            <td><InstallationStatusBadge text={needsCheck ? 'À vérifier' : 'Confirmée'} kind={needsCheck ? 'watch' : 'secure'} /></td>
            <td className="installationListLastData">{item.last}</td>
          </tr>
        })}</tbody>
      </table>
    </div>
    {installations.length===0&&<TableEmptyState icon={SolarPanel} title="Aucune installation trouvée" description="Modifiez les filtres ou recherchez un autre client ou identifiant d’installation." onReset={()=>{onQueryChange('');onFiltersChange(defaultInstallationFilters);onStatusChange('all');onResetScope()}}/>}
    <footer><span>Affichage de {installations.length} sur {total.toLocaleString('fr-FR')} installations</span><nav aria-label="Pagination"><button type="button" aria-label="Page précédente"><ChevronLeft size={17} /></button><button type="button" className="current" aria-current="page">1</button><button type="button">2</button><button type="button">3</button><button type="button">4</button><button type="button">5</button><span>…</span><button type="button">858</button><button type="button" aria-label="Page suivante"><ChevronRight size={17} /></button></nav></footer>
  </section>
}
