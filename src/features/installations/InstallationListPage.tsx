import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import * as I from 'lucide-react'
import type { InstallationSummary } from '../../domain/installations'
import { defaultInstallationFilters, installationMatchesFilters } from '../../domain/installation-filters'
import { Button, CreationActions, CreationPage, CreationSection, CreationSummary, ExportMenu, Input, Select, TableEmptyState } from '../../shared/ui'
import { workspaceActor, workspaceShops } from '../access/workspace'
import { useOrganizationFilters } from '../access/operational-filters'
import { readWorkspaceSettings } from '../settings/data'
import { operationalDateKey } from '../../domain/operational-filters'
import { workspaceManager } from '../../domain/workspace-access'
import { addInstallation, demoInstallation, installationShop, readInstallationRecords } from './commissioned-installations'
import { useDemoTelemetry } from './useDemoTelemetry'
import { InstallationListTable } from './InstallationListTable'
import { InstallationKpis } from './InstallationKpis'

function InstallationCreate({ shops, onClose, onAdd }: {
  shops: ReturnType<typeof workspaceShops>
  onClose: () => void
  onAdd: (draft: Parameters<typeof addInstallation>[0]) => string | undefined
}) {
  const [draft, setDraft] = useState({ client: '', site: 'Maison individuelle', location: 'Kinshasa', shopId: shops[0]?.id ?? '' })
  const [error, setError] = useState('')
  return <CreationPage title="Ajouter une installation" description="Renseignez les informations de l’installation à ajouter au parc solaire." backLabel="Retour au parc solaire" onBack={onClose}
    summary={<CreationSummary title="Résumé de l’installation" icon={I.SolarPanel} items={[
      { label: 'Client', value: draft.client.trim() || '—' }, { label: 'Site', value: draft.site },
      { label: 'Shop', value: shops.find(shop => shop.id === draft.shopId)?.name || '—' },
    ]} />}>
    <form className="creationForm" onSubmit={event => {
      event.preventDefault()
      setError(draft.client.trim() ? onAdd(draft) ?? '' : 'Renseignez le nom du client.')
    }}>
      <CreationSection title="Informations du site" icon={I.SolarPanel}><div className="creationFields">
        <label>Client<Input required value={draft.client} onChange={event => setDraft({ ...draft, client: event.target.value })} placeholder="Nom du client ou de l’entreprise" /></label>
        {shops.length > 1 && <label>Shop de l’installation<Select value={draft.shopId} onChange={event => setDraft({ ...draft, shopId: event.target.value })}>
          {shops.map(shop => <option key={shop.id} value={shop.id}>{shop.name}</option>)}
        </Select></label>}
        <label>Type de site<Select value={draft.site} onChange={event => setDraft({ ...draft, site: event.target.value })}><option>Maison individuelle</option><option>Commerce</option><option>École</option></Select></label>
        <label>Localisation<Input required value={draft.location} onChange={event => setDraft({ ...draft, location: event.target.value })} placeholder="Commune ou quartier" /></label>
      </div></CreationSection>
      {error && <p className="accessError" role="alert">{error}</p>}
      <CreationActions onCancel={onClose}><Button type="submit"><I.Plus size={16}/>Ajouter l’installation</Button></CreationActions>
    </form>
  </CreationPage>
}
export function InstallationListPage(){
  const [query,setQuery]=useState('')
  const [filters,setFilters]=useState(defaultInstallationFilters)
  const [status,setStatus]=useState<'all' | InstallationSummary['status']>('all')
  const [records,setInstallations]=useState<InstallationSummary[]>(readInstallationRecords)
  const telemetry = useDemoTelemetry(records.includes(demoInstallation.summary))
  const installations = records.map(item => item === demoInstallation.summary ? telemetry.summary : item)
  const [params, setParams] = useSearchParams()
  const addingInstallation = params.get('action') === 'nouveau'
  const closeCreation = () => setParams(current => {
    const next = new URLSearchParams(current)
    next.delete('action')
    return next
  }, { replace: true })
  const startCreation = () => setParams(current => {
    const next = new URLSearchParams(current)
    next.set('action', 'nouveau')
    return next
  })
  const [period,setPeriod]=useState('30 derniers jours')
  const [periodMenuOpen,setPeriodMenuOpen]=useState(false)
  const periodFilterRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!periodMenuOpen)return
    const close=(event:MouseEvent)=>{if(periodFilterRef.current&&!periodFilterRef.current.contains(event.target as Node))setPeriodMenuOpen(false)}
    document.addEventListener('mousedown',close)
    return ()=>document.removeEventListener('mousedown',close)
  },[periodMenuOpen])
  const [notice, setNotice] = useState('')
  const actor = workspaceActor(), shops = workspaceShops(actor)
  const scope = useOrganizationFilters(readWorkspaceSettings(), 'Date d’entrée au parc. Renseignez seulement « Au » pour voir le parc cumulé à cette date. État actuel des installations.')
  const scopedInstallations = scope.apply(installations, item => installationShop(item.id), (item, timezone) => operationalDateKey(item.addedAt, timezone))
  const filtered=scopedInstallations.filter(item=>(status==='all'||item.status===status)&&`${item.id} ${item.address} ${item.client} ${item.phone ?? ""} ${item.site} ${item.location}`.toLowerCase().includes(query.toLowerCase())&&installationMatchesFilters(item,filters))
  const canAdd = workspaceManager(actor) && shops.length > 0
  const installationCount = scopedInstallations.length
  if (addingInstallation) return canAdd ? <InstallationCreate shops={shops} onClose={closeCreation} onAdd={draft => {
    try { addInstallation(draft); setInstallations(readInstallationRecords()); closeCreation(); setNotice('Installation ajoutée au parc solaire.') }
    catch (cause) { return cause instanceof Error ? cause.message : 'Enregistrement impossible.' }
  }} /> : <CreationPage title="Ajouter une installation" backLabel="Retour au parc solaire" onBack={closeCreation}>
    <TableEmptyState icon={I.SolarPanel} title="Ajout indisponible" description="Un responsable peut ajouter une installation dans un shop actif de son périmètre." />
  </CreationPage>
  return <section className="workspacePage parcSolarPage">
    {notice && <p role="status">{notice}</p>}
    <div className="workspaceHeading parcSolarHead"><div><h1>Parc solaire</h1><p>Vue d’ensemble de toutes vos installations connectées.</p></div><div className="workspaceActions parcSolarActions">{actor?.role !== 'admin' && <div className="parcPeriodFilter" ref={periodFilterRef}><button className="parcDateRange" type="button" aria-haspopup="listbox" aria-expanded={periodMenuOpen} onClick={()=>setPeriodMenuOpen(open=>!open)}><I.CalendarDays size={17}/>{period}<I.ChevronDown size={16}/></button>{periodMenuOpen&&<div className="parcPeriodMenu" role="listbox" aria-label="Période affichée">{['Aujourd’hui','7 derniers jours','30 derniers jours','90 derniers jours'].map(option=><button type="button" role="option" aria-selected={period===option} className={period===option?'selected':''} key={option} onClick={()=>{setPeriod(option);setPeriodMenuOpen(false)}}>{option}{period===option&&<I.Check size={16}/>}</button>)}</div>}</div>}<ExportMenu title="Liste des installations" fileName="liste-des-installations" columns={['Installation','Adresse','Client','Téléphone','Production','Consommation','Intégrité','Dernière donnée']} rows={filtered.map(item=>[item.id,item.address,item.client,item.phone??'',item.production,item.consumption,item.boxIntegrity+' · '+item.boxPosition,item.last])}/>{canAdd && <button type="button" className="workspacePrimaryAction" onClick={startCreation}><I.Plus size={17}/>Ajouter une installation</button>}</div></div>
    {scope.controls}
    <InstallationKpis statuses={scopedInstallations.map(item => item.status)} />
    <InstallationListTable installations={filtered} allInstallations={scopedInstallations} status={status} onStatusChange={setStatus} total={installationCount} query={query} onQueryChange={setQuery} filters={filters} onFiltersChange={setFilters} onResetScope={scope.reset}/>
  </section>
}
