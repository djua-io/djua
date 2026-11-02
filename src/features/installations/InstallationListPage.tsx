import { useEffect, useRef, useState } from 'react'
import * as I from 'lucide-react'
import type { InstallationSummary } from '../../domain/installations'
import { defaultInstallationFilters, installationMatchesFilters } from '../../domain/installation-filters'
import { Button, ExportMenu, Input, KpiCard, KpiGrid, Modal, Select } from '../../shared/ui'
import { readInstallationRecords } from './commissioned-installations'
import { InstallationListTable } from './InstallationListTable'

function InstallationAddDialog({onClose,onAdd}:{onClose:()=>void,onAdd:(draft:{client:string;site:string;location:string})=>void}){const [draft,setDraft]=useState({client:'',site:'Maison individuelle',location:'Kinshasa'});return <Modal role="dialog" aria-modal="true" aria-labelledby="new-installation-title" onRequestClose={onClose}><form className="modal installationAddDialog" onSubmit={event=>{event.preventDefault();if(draft.client.trim())onAdd(draft)}}><button type="button" className="close" aria-label="Fermer" onClick={onClose}>×</button><h2 id="new-installation-title">Ajouter une installation</h2><p>Renseignez les informations essentielles pour l’ajouter au parc solaire.</p><div className="form"><label>Client<Input required value={draft.client} onChange={event=>setDraft(current=>({...current,client:event.target.value}))} placeholder="Nom du client ou de l’entreprise"/></label><label>Type de site<Select value={draft.site} onChange={event=>setDraft(current=>({...current,site:event.target.value}))}><option>Maison individuelle</option><option>Commerce</option><option>École</option></Select></label><label>Localisation<Input required value={draft.location} onChange={event=>setDraft(current=>({...current,location:event.target.value}))} placeholder="Commune ou quartier"/></label></div><footer><Button secondary onClick={onClose}>Annuler</Button><Button><I.Plus size={16}/>Ajouter l’installation</Button></footer></form></Modal>}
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
  const filtered=installations.filter(item=>(status==='all'||item.status===status)&&`${item.id} ${item.address} ${item.client} ${item.phone ?? ""} ${item.site} ${item.location}`.toLowerCase().includes(query.toLowerCase())&&installationMatchesFilters(item,filters))
  const installationCount=4281+installations.length
  const periodMetrics:{[key:string]:[string,string,string]}={"Aujourd’hui":['4 041','17','5'],'7 derniers jours':['4 035','71','21'],'30 derniers jours':['4 041','187','58'],'90 derniers jours':['4 018','416','122']}
  const [healthy,watch,critical]=periodMetrics[period]
  const share=(value:string)=>(Number(value.replace(/\s/g,''))/installationCount*100).toLocaleString('fr-FR',{maximumFractionDigits:1})+' % du parc'
  return <section className="workspacePage parcSolarPage">
    {addingInstallation&&<InstallationAddDialog onClose={()=>setAddingInstallation(false)} onAdd={draft=>{setInstallations(current=>[{id:`INS-${String(1200+current.length).padStart(5,'0')}`,client:draft.client,site:draft.site,location:draft.location,address:draft.location,production:'Normale',consumption:'Normale',boxPosition:'Confirmée',positionNeedsCheck:false,boxIntegrity:'Intact',integrityNeedsCheck:false,global:'En bon état',last:'À l’instant',lastDataAgeMinutes:0,status:'normal'},...current]);setAddingInstallation(false)}}/>}
    <div className="workspaceHeading parcSolarHead"><div><h1>Parc solaire</h1><p>Vue d’ensemble de toutes vos installations connectées.</p></div><div className="workspaceActions parcSolarActions"><div className="parcPeriodFilter" ref={periodFilterRef}><button className="parcDateRange" type="button" aria-haspopup="listbox" aria-expanded={periodMenuOpen} onClick={()=>setPeriodMenuOpen(open=>!open)}><I.CalendarDays size={17}/>{period}<I.ChevronDown size={16}/></button>{periodMenuOpen&&<div className="parcPeriodMenu" role="listbox" aria-label="Période affichée">{['Aujourd’hui','7 derniers jours','30 derniers jours','90 derniers jours'].map(option=><button type="button" role="option" aria-selected={period===option} className={period===option?'selected':''} key={option} onClick={()=>{setPeriod(option);setPeriodMenuOpen(false)}}>{option}{period===option&&<I.Check size={16}/>}</button>)}</div>}</div><ExportMenu title="Liste des installations" fileName="liste-des-installations" columns={['Installation','Adresse','Client','Téléphone','Production','Consommation','Intégrité','Dernière donnée']} rows={filtered.map(item=>[item.id,item.address,item.client,item.phone??'',item.production,item.consumption,item.boxIntegrity+' · '+item.boxPosition,item.last])}/><button type="button" className="workspacePrimaryAction" onClick={()=>setAddingInstallation(true)}><I.Plus size={17}/>Ajouter une installation</button></div></div>
    <KpiGrid label="Indicateurs du parc solaire">
      <KpiCard icon={I.Box} tone="neutral" label="Installations" value={installationCount.toLocaleString('fr-FR')} description="Total des installations connectées" trend={{value:'+6%',direction:'up',tone:'positive'}}/>
      <KpiCard icon={I.Wifi} tone="green" label="En bon état (en ligne)" value={healthy} description={share(healthy)} trend={period==='30 derniers jours'?{value:'+4%',direction:'up',tone:'positive'}:undefined}/>
      <KpiCard icon={I.TriangleAlert} tone="amber" label="À surveiller" value={watch} description={share(watch)} trend={period==='30 derniers jours'?{value:'-12%',direction:'down',tone:'positive'}:undefined}/>
      <KpiCard icon={I.CircleAlert} tone="red" label="Critique" value={critical} description={share(critical)} trend={period==='30 derniers jours'?{value:'-8%',direction:'down',tone:'positive'}:undefined}/>
    </KpiGrid>
    <InstallationListTable installations={filtered} allInstallations={installations} status={status} onStatusChange={setStatus} total={installationCount} query={query} onQueryChange={setQuery} filters={filters} onFiltersChange={setFilters}/>
  </section>
}
