import { useEffect, useRef, useState } from 'react'
import * as I from 'lucide-react'
import type { InstallationSummary } from '../../domain/installations'
import { defaultInstallationFilters, installationMatchesFilters } from '../../domain/installation-filters'
import { Button, ExportMenu, Input, Modal, Select } from '../../shared/ui'
import { workspaceActor, workspaceShops } from '../access/workspace'
import { useOrganizationFilters } from '../access/operational-filters'
import { readWorkspaceSettings } from '../settings/data'
import { operationalDateKey } from '../../domain/operational-filters'
import { workspaceManager } from '../../domain/workspace-access'
import { addInstallation, installationShop, readInstallationRecords } from './commissioned-installations'
import { InstallationListTable } from './InstallationListTable'
import { InstallationKpis } from './InstallationKpis'

function InstallationAddDialog({ shops, onClose, onAdd }: {
  shops: ReturnType<typeof workspaceShops>
  onClose: () => void
  onAdd: (draft: Parameters<typeof addInstallation>[0]) => void
}) {
  const [draft, setDraft] = useState({ client: '', site: 'Maison individuelle', location: 'Kinshasa', shopId: shops[0]?.id ?? '' })
  return <Modal role="dialog" aria-modal="true" aria-labelledby="new-installation-title" onRequestClose={onClose}>
    <form className="modal installationAddDialog" onSubmit={event => {
      event.preventDefault()
      if (draft.client.trim()) onAdd(draft)
    }}>
      <button type="button" className="close" aria-label="Fermer" onClick={onClose}>×</button>
      <h2 id="new-installation-title">Ajouter une installation</h2>
      <p>Renseignez les informations essentielles pour l’ajouter au parc solaire.</p>
      <div className="form">
        <label>Client<Input required value={draft.client} onChange={event => setDraft({ ...draft, client: event.target.value })} placeholder="Nom du client ou de l’entreprise" /></label>
        {shops.length > 1 && <label>Shop de l’installation<Select value={draft.shopId} onChange={event => setDraft({ ...draft, shopId: event.target.value })}>
          {shops.map(shop => <option key={shop.id} value={shop.id}>{shop.name}</option>)}
        </Select></label>}
        <label>Type de site<Select value={draft.site} onChange={event => setDraft({ ...draft, site: event.target.value })}><option>Maison individuelle</option><option>Commerce</option><option>École</option></Select></label>
        <label>Localisation<Input required value={draft.location} onChange={event => setDraft({ ...draft, location: event.target.value })} placeholder="Commune ou quartier" /></label>
      </div>
      <footer><Button secondary onClick={onClose}>Annuler</Button><Button type="submit"><I.Plus size={16}/>Ajouter l’installation</Button></footer>
    </form>
  </Modal>
}
export function InstallationListPage(){
  const [query,setQuery]=useState('')
  const [filters,setFilters]=useState(defaultInstallationFilters)
  const [status,setStatus]=useState<'all' | InstallationSummary['status']>('all')
  const [installations,setInstallations]=useState<InstallationSummary[]>(readInstallationRecords)
  const [addingInstallation,setAddingInstallation]=useState(false)
  const [period,setPeriod]=useState('30 derniers jours')
  const [periodMenuOpen,setPeriodMenuOpen]=useState(false)
  const periodFilterRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!periodMenuOpen)return
    const close=(event:MouseEvent)=>{if(periodFilterRef.current&&!periodFilterRef.current.contains(event.target as Node))setPeriodMenuOpen(false)}
    document.addEventListener('mousedown',close)
    return ()=>document.removeEventListener('mousedown',close)
  },[periodMenuOpen])
  const [error, setError] = useState('')
  const actor = workspaceActor(), shops = workspaceShops(actor)
  const scope = useOrganizationFilters(readWorkspaceSettings(), 'Date d’entrée au parc. Renseignez seulement « Au » pour voir le parc cumulé à cette date. État actuel des installations.')
  const scopedInstallations = scope.apply(installations, item => installationShop(item.id), (item, timezone) => operationalDateKey(item.addedAt, timezone))
  const filtered=scopedInstallations.filter(item=>(status==='all'||item.status===status)&&`${item.id} ${item.address} ${item.client} ${item.phone ?? ""} ${item.site} ${item.location}`.toLowerCase().includes(query.toLowerCase())&&installationMatchesFilters(item,filters))
  const canAdd = workspaceManager(actor) && shops.length > 0
  const installationCount = scopedInstallations.length
  return <section className="workspacePage parcSolarPage">
    {error && <p role="alert">{error}</p>}
    {addingInstallation && canAdd && <InstallationAddDialog shops={shops} onClose={() => setAddingInstallation(false)} onAdd={draft => {
      try { addInstallation(draft); setInstallations(readInstallationRecords()); setAddingInstallation(false); setError('') }
      catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.') }
    }} />}
    <div className="workspaceHeading parcSolarHead"><div><h1>Parc solaire</h1><p>Vue d’ensemble de toutes vos installations connectées.</p></div><div className="workspaceActions parcSolarActions">{actor?.role !== 'admin' && <div className="parcPeriodFilter" ref={periodFilterRef}><button className="parcDateRange" type="button" aria-haspopup="listbox" aria-expanded={periodMenuOpen} onClick={()=>setPeriodMenuOpen(open=>!open)}><I.CalendarDays size={17}/>{period}<I.ChevronDown size={16}/></button>{periodMenuOpen&&<div className="parcPeriodMenu" role="listbox" aria-label="Période affichée">{['Aujourd’hui','7 derniers jours','30 derniers jours','90 derniers jours'].map(option=><button type="button" role="option" aria-selected={period===option} className={period===option?'selected':''} key={option} onClick={()=>{setPeriod(option);setPeriodMenuOpen(false)}}>{option}{period===option&&<I.Check size={16}/>}</button>)}</div>}</div>}<ExportMenu title="Liste des installations" fileName="liste-des-installations" columns={['Installation','Adresse','Client','Téléphone','Production','Consommation','Intégrité','Dernière donnée']} rows={filtered.map(item=>[item.id,item.address,item.client,item.phone??'',item.production,item.consumption,item.boxIntegrity+' · '+item.boxPosition,item.last])}/>{canAdd && <button type="button" className="workspacePrimaryAction" onClick={()=>setAddingInstallation(true)}><I.Plus size={17}/>Ajouter une installation</button>}</div></div>
    {scope.controls}
    <InstallationKpis statuses={scopedInstallations.map(item => item.status)} />
    <InstallationListTable installations={filtered} allInstallations={scopedInstallations} status={status} onStatusChange={setStatus} total={installationCount} query={query} onQueryChange={setQuery} filters={filters} onFiltersChange={setFilters} onResetScope={scope.reset}/>
  </section>
}
