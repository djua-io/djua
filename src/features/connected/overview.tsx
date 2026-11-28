import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ClipboardCheck, FileText, SolarPanel, Wrench } from 'lucide-react'
import { ExportMenu, KpiCard, KpiGrid } from '../../shared/ui'
import { quoteLabels, ticketLabels, commissioningLabels } from '../../shared/api/adapters'
import { api, required, useIdentity, useRead } from './session'
import { Facts, Pager, Read } from './controls'
import { CommissioningDetail, TicketDetail } from './operations'

type Module='devis'|'mise-en-service'|'installations'|'interventions'
const names:Record<Module,string>={devis:'Devis','mise-en-service':'Mises en service',installations:'Parc solaire',interventions:'Interventions'}
const labels:Record<string,string>={...quoteLabels,...ticketLabels,...commissioningLabels}
export function Records({module}:{module:Module}) {
  const [params]=useSearchParams()
  const id=params.get(module==='interventions'?'ticket':'dossier')
  if(id&&module==='mise-en-service')return <CommissioningDetail key={id} id={id}/>
  if(id&&module==='interventions')return <TicketDetail key={id} id={id}/>
  return <List key={module} module={module}/>
}
function List({module}:{module:Module}) {
  const who=useIdentity(), [page,setPage]=useState(0),[search,setSearch]=useState(''),[shop,setShop]=useState('')
  const source=useRead(JSON.stringify([module,page,search,shop]),async signal=>{
    const options={params:{query:{page,size:20,search:search||undefined,shopId:shop||undefined,
      ...(module==='installations'&&{active:true})}},signal}
    const routes={devis:'/api/v1/workspace/quotes','mise-en-service':'/api/v1/workspace/commissioning',installations:'/api/v1/workspace/installations',interventions:'/api/v1/workspace/tickets'} as const
    const data=required((await api.GET(routes[module],options)).data)
    return {total:data.totalPages??0,count:data.totalElements??0,rows:(data.content??[]).map(r=>({
      id:r.id,ref:r.reference,client:r.customer?.name,shop:r.shop?.name,
      status:('active' in r ? (r.active?'Active':'En préparation') : ('displayStatus' in r ? labels[r.displayStatus??''] : 'status' in r?labels[r.status??'']:'—')),
      detail:'kitName' in r?r.kitName:'problem' in r?r.problem:''
    }))}
  })
  const path=(id?:string)=>'/'+module+(module==='mise-en-service'?'?dossier=':module==='interventions'?'?ticket=':'/')+id
  return <><h1>{names[module]}</h1><div className="liveCard"><div className="liveToolbar"><label>Rechercher<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} placeholder="Référence, client ou adresse"/></label><label>Shop<select value={shop} onChange={e=>{setShop(e.target.value);setPage(0)}}><option value="">Tous les shops autorisés</option>{who.shops?.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    {module==='devis'&&<Link to="/clients">Préparer un nouveau devis</Link>}{module==='interventions'&&who.permissions?.includes('tickets.create')&&<Link to="/installations">Signaler un incident sur une installation</Link>}</div></div>
    <section className="liveCard"><Read source={source}>{data=><><p>{data.count} dossier(s)</p><table className="liveTable"><thead><tr><th>Référence</th><th>Client</th><th>Shop</th><th>Statut</th><th>Détail</th></tr></thead><tbody>{data.rows.map(r=><tr key={r.id}><td><Link to={path(r.id)}>{r.ref}</Link></td><td>{r.client}</td><td>{r.shop}</td><td>{r.status}</td><td>{r.detail}</td></tr>)}</tbody></table>{!data.rows.length&&<p>Aucun dossier pour cette sélection.</p>}<Pager page={page} total={data.total} onChange={setPage}/></>}</Read></section></>
}
export function Dashboard({reports=false}:{reports?:boolean}) {
  const who=useIdentity(), [shops,setShops]=useState<string[]>([]),[from,setFrom]=useState(''),[to,setTo]=useState('')
  const source=useRead(JSON.stringify([shops,from,to]),async signal=>required((await api.GET('/api/v1/workspace/dashboard',{params:{query:{shopIds:shops.length?shops:undefined,from:from||undefined,to:to||undefined}},signal})).data))
  return <><h1>{reports?'Rapports d’activité':'Tableau de bord'}</h1><section className="liveCard liveToolbar"><label>Du<input type="date" value={from} max={to||undefined} onChange={e=>setFrom(e.target.value)}/></label><label>Au<input type="date" value={to} min={from||undefined} onChange={e=>setTo(e.target.value)}/></label>
    {(who.shops?.length??0)>1&&<label>Shops (aucune sélection = tous)<select multiple value={shops} onChange={e=>setShops(Array.from(e.target.selectedOptions,x=>x.value))}>{who.shops?.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}</section>
    <Read source={source}>{d=><><KpiGrid label="Activité">{who.permissions?.includes('quotes.read')&&d.quotes&&<KpiCard icon={FileText} label="Devis" value={d.quotes.total} description={d.quotes.accepted+' acceptés'} tone="orange"/>}<KpiCard icon={ClipboardCheck} label="Mises en service" value={d.commissioning?.total} description={d.commissioning?.toPlan+' à planifier'} tone="blue"/><KpiCard icon={SolarPanel} label="Installations" value={d.installations?.total} description={d.installations?.active+' actives'} tone="green"/><KpiCard icon={Wrench} label="Interventions" value={d.tickets?.open} description={d.tickets?.criticalOpen+' critiques ouvertes'} tone="amber"/></KpiGrid>
    <section className="liveCard"><h2>Suivi opérationnel</h2><Facts pairs={operationalMetrics(d)}/>
      {reports && <ExportMenu title="Djúa · Rapport d’activité" fileName="rapport-djua" columns={['Indicateur','Valeur']}
        rows={[
          ...(who.permissions?.includes('quotes.read') ? [['Devis enregistrés',d.quotes?.total],['Devis acceptés',d.quotes?.accepted]] : []),
          ['Mises en service',d.commissioning?.total],['Installations actives',d.installations?.active],['Tickets ouverts',d.tickets?.open],
          ...operationalMetrics(d),
        ].map(([label,n])=>[String(label),n==null?'Non mesuré':String(n)])}/>}
    </section></>}</Read></>
}

function operationalMetrics(d:import('../../shared/api/client').components['schemas']['Dashboard']):[string,number|undefined][] {
  return [
    ['Mises en service en retard',d.commissioning?.overdue],
    ['Installations sans relevé',d.installations?.withoutTelemetry],
    ['Installations avec relevé ancien',d.installations?.staleTelemetry],
    ['Tickets à affecter',d.tickets?.unassignedOpen],
    ['Tickets à clôturer',d.tickets?.awaitingClosure],
  ]
}
