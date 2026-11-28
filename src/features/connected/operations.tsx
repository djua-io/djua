import { Link, useNavigate, useParams } from 'react-router-dom'
import { useState } from 'react'
import { commissioningLabels, completionPayload, priorityLabels, ticketLabels } from '../../shared/api/adapters'
import { api, formatDate, required, useIdentity, useRead } from './session'
import { Action, Facts, Field, Options, Read, num, val } from './controls'
import { History } from './history'
import { commissioningChecks } from '../../domain/commissioning'

export function CommissioningDetail({id}:{id:string}) {
  const who=useIdentity(), permissions=who.permissions??[]
  const source=useRead(id,async signal=>{
    const record=required((await api.GET('/api/v1/workspace/commissioning/{id}',{params:{path:{id}},signal})).data)
    const roster=permissions.includes('commissioning.plan')?required((await api.GET('/api/v1/workspace',{signal})).data).technicians:[]
    return {record,roster}
  })
  return <Read source={source}>{({record:r,roster})=>{
    const technicians=(roster??[]).filter(t=>t.available && t.shopId===r.shop?.id && t.skills?.includes('installation') && t.zones?.includes(r.customer?.zone??''))
    return <><h1>Mise en service {r.reference}</h1><section className="liveCard"><Facts pairs={[['Client',r.customer?.name],['Adresse',r.customer?.address],['Origine',r.kitSaleId?'Vente directe de kit':r.quoteReference],['Kit',r.kitName],['Statut',r.displayStatus&&commissioningLabels[r.displayStatus]],['Technicien',r.technician?.name],['Rendez-vous',formatDate(r.scheduledDate)],['Créneau',r.timeSlot]]}/>
    {r.equipment?.map(i=><p key={i.productId}>{i.quantity} × {i.name}</p>)}
    {r.installationId&&<Link to={'/installations/'+r.installationId}>Ouvrir l’installation</Link>}</section>
    {r.status!=='COMPLETED'&&permissions.includes('commissioning.plan')&&<section className="liveCard"><h2>Planification</h2>{technicians.length?<Action label="Enregistrer le rendez-vous" save={async d=>{
      await api.POST('/api/v1/commissioning/{id}/plan',{params:{path:{id}},body:{technicianId:val(d,'tech'),scheduledDate:val(d,'date'),timeSlot:val(d,'slot'),note:val(d,'note')}});source.refresh()
    }}><Options name="tech" label="Technicien disponible" options={technicians} initial={r.technician?.id}/><Field label="Date" type="date" name="date" defaultValue={r.scheduledDate}/><Field label="Créneau" name="slot" placeholder="09:00–12:00" defaultValue={r.timeSlot}/><Field label="Note" name="note" required={false}/></Action>:<p>Aucun technicien disponible pour cette zone et ce shop.</p>}</section>}
    {r.status==='PLANNED'&&permissions.includes('commissioning.complete')&&<section className="liveCard"><h2>Réception de l’installation</h2><Action label="Terminer la mise en service" save={async d=>{
      await api.POST('/api/v1/commissioning/{id}/complete',{params:{path:{id}},body:completionPayload({latitude:val(d,'lat'),longitude:val(d,'lng'),hasBox:!!val(d,'box'),boxId:val(d,'box'),checks:d.getAll('check').map(String),workflow:{finalConfirmed:d.has('confirmed')}})});source.refresh()
    }}><Field label="Latitude" name="lat" type="number" step="any" min="-90" max="90"/><Field label="Longitude" name="lng" type="number" step="any" min="-180" max="180"/><Field label="Identifiant du boîtier" name="box" required={false}/>
      {commissioningChecks.map(({id,label})=><label key={id}><input required type="checkbox" name="check" value={id}/>{label}</label>)}<label><input required type="checkbox" name="confirmed"/>Validation finale</label></Action></section>}
    <History kind="commissioning" id={id}/></>
  }}</Read>
}
const categories={PRODUCTION:'Production',CONSUMPTION:'Consommation',COMMUNICATION:'Communication',INTEGRITY:'Intégrité',BATTERY:'Batterie'} as const
export function InstallationDetail() {
  const id=useParams().id!, who=useIdentity(), nav=useNavigate()
  const source=useRead(id,async signal=>required((await api.GET('/api/v1/workspace/installations/{id}',{params:{path:{id}},signal})).data))
  const can=(p:string)=>who.permissions?.includes(p)
  return <Read source={source}>{r=><><h1>Installation {r.reference}</h1><section className="liveCard"><Facts pairs={[
    ['Client',r.customer?.name],['Kit',r.kitName],['État',r.active?'Active':'En préparation'],['Technicien',r.technician?.name],
    ['Dernière observation',formatDate(r.monitoring?.lastObservedAt)],['Dernière réception',formatDate(r.monitoring?.lastReceivedAt)],
    ['Fraîcheur',({NO_DATA:'Aucune donnée',CURRENT:'Relevé récent',STALE:'Relevé ancien'} as Record<string,string>)[r.monitoring?.communication??'']],
    ['Source du relevé',({MANUAL:'Manuel',SIMULATED:'Simulé'} as Record<string,string>)[r.monitoring?.source??'']],
    ['Production relevée (Wh)',r.monitoring?.latest?.productionWh],['Consommation relevée (Wh)',r.monitoring?.latest?.consumptionWh],
    ['Batterie (%)',r.monitoring?.latest?.batteryPercent],['Alertes ouvertes',r.monitoring?.activeAlerts],
  ]}/></section>
    {r.active&&can('telemetry.create')&&<section className="liveCard"><h2>Relevé manuel</h2><Action label="Enregistrer le relevé" save={async d=>{
      await api.POST('/api/v1/installations/{id}/telemetry',{params:{path:{id}},body:{source:'MANUAL',sampleId:crypto.randomUUID(),observedAt:new Date(val(d,'time')).toISOString(),batteryPercent:num(d,'battery'),productionWh:val(d,'production')?num(d,'production'):undefined,consumptionWh:val(d,'consumption')?num(d,'consumption'):undefined}});source.refresh()
    }}><Field label="Observation (heure locale)" type="datetime-local" name="time"/><Field label="Batterie (%)" type="number" min="0" max="100" step="any" name="battery"/><Field label="Production (Wh)" type="number" step="any" min="0" name="production" required={false}/><Field label="Consommation (Wh)" type="number" step="any" min="0" name="consumption" required={false}/></Action></section>}
    {r.active&&can('tickets.create')&&<section className="liveCard"><h2>Signaler un incident</h2><Action label="Ouvrir une intervention" save={async d=>{
      const ticket=required((await api.POST('/api/v1/tickets',{body:{installationId:id,category:val(d,'category') as keyof typeof categories,priority:val(d,'priority') as keyof typeof priorityLabels,problem:val(d,'problem'),mode:val(d,'mode') as 'REMOTE'|'ON_SITE',observations:val(d,'notes')}})).data);nav('/interventions?ticket='+ticket.id)
    }}><Options label="Catégorie" name="category" options={Object.entries(categories).map(([id,name])=>({id,name}))}/><Options label="Priorité" name="priority" initial="NORMAL" options={Object.entries(priorityLabels).map(([id,name])=>({id,name}))}/><Options name="mode" label="Intervention" initial="ON_SITE" options={[{id:'REMOTE',name:'À distance'},{id:'ON_SITE',name:'Sur site'}]}/><Field label="Problème" name="problem"/><Field label="Observations" name="notes" required={false}/></Action></section>}
    <History kind="installation" id={id}/></>}</Read>
}
type Stage=keyof typeof ticketLabels
const transitions: Record<Stage,Stage[]>={NEW:['TO_QUALIFY','ON_HOLD'],TO_QUALIFY:['ON_HOLD','RESOLVED'],ASSIGNED:['AWAITING_CONTACT','SCHEDULED','IN_PROGRESS','ON_HOLD','RESOLVED'],AWAITING_CONTACT:['SCHEDULED','IN_PROGRESS','ON_HOLD','RESOLVED'],SCHEDULED:['IN_PROGRESS','ON_HOLD'],IN_PROGRESS:['ON_HOLD','RESOLVED'],ON_HOLD:['TO_QUALIFY','IN_PROGRESS','RESOLVED'],RESOLVED:['CLOSED','IN_PROGRESS'],CLOSED:[]}
export function TicketDetail({id}:{id:string}) {
  const who=useIdentity(), [target,setTarget]=useState<Stage|''>('')
  const source=useRead(id,async signal=>required((await api.GET('/api/v1/workspace/tickets/{id}',{params:{path:{id}},signal})).data))
  return <Read source={source}>{r=>{
    const allowed=(r.status?transitions[r.status]:[]).filter(s=>(s!=='CLOSED'||who.permissions?.includes('tickets.close')) && (!['IN_PROGRESS','SCHEDULED','AWAITING_CONTACT'].includes(s)||r.technician?.id))
    return <><h1>Intervention {r.reference}</h1><section className="liveCard"><h2>{r.problem}</h2><Facts pairs={[['Client',r.customer?.name],['Shop',r.shop?.name],['Technicien',r.technician?.name],['Statut',r.status&&ticketLabels[r.status]],['Priorité',r.priority&&priorityLabels[r.priority]],['Observations',r.observations],['Note',r.note],['Cause',r.cause],['Solution',r.solution]]}/><Link to={'/installations/'+r.installationId}>Installation {r.installationReference}</Link></section>
      {who.permissions?.includes('tickets.assign')&&r.status!=='CLOSED'&&r.status!=='RESOLVED'&&<section className="liveCard"><h2>Affectation</h2><Action label="Affecter" save={async d=>{await api.POST('/api/v1/tickets/{id}/assign',{params:{path:{id}},body:{technicianId:val(d,'tech')||undefined}});source.refresh()}}><Options name="tech" label="Technicien (vide pour affectation automatique)" options={(who.technicians??[]).filter(t=>t.available&&t.shopId===r.shop?.id)} optional/></Action></section>}
      {r.status!=='CLOSED'&&who.permissions?.includes('tickets.updateDetails')&&<section className="liveCard"><h2>Traitement</h2><Action label="Enregistrer la note" save={async d=>{await api.PUT('/api/v1/tickets/{id}/details',{params:{path:{id}},body:{mode:val(d,'mode') as 'REMOTE'|'ON_SITE',note:val(d,'note')}});source.refresh()}}><Options name="mode" label="Mode" initial={r.mode} options={[{id:'REMOTE',name:'À distance'},{id:'ON_SITE',name:'Sur site'}]}/><Field label="Note" name="note" defaultValue={r.note} required={false}/></Action></section>}
      {allowed.length>0&&who.permissions?.includes('tickets.transition')&&<section className="liveCard"><h2>Suivi</h2><Action label="Confirmer le statut" save={async d=>{if(!target)return;await api.POST('/api/v1/tickets/{id}/status',{params:{path:{id}},body:{status:target,holdReason:val(d,'hold')||undefined,scheduledDate:val(d,'date')||undefined,cause:val(d,'cause')||undefined,solution:val(d,'solution')||undefined,closureVerified:d.has('confirmed')}});setTarget('');source.refresh()}}>
        <label>Nouveau statut<select required value={target} onChange={e=>setTarget(e.target.value as Stage)}><option value="">Sélectionner…</option>{allowed.map(s=><option value={s} key={s}>{ticketLabels[s]}</option>)}</select></label>
        {target==='ON_HOLD'&&<Field label="Motif" name="hold"/>}{target==='SCHEDULED'&&<Field label="Date" name="date" type="date"/>}
        {(target==='RESOLVED'||target==='CLOSED')&&<><Field label="Cause confirmée" name="cause" defaultValue={r.cause}/><Field label="Solution appliquée" name="solution" defaultValue={r.solution}/></>}{target==='CLOSED'&&<label><input required type="checkbox" name="confirmed"/>Clôture vérifiée</label>}</Action></section>}
      <History kind="intervention" id={id}/></>
  }}</Read>
}
