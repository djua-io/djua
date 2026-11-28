import { useState } from 'react'
import { Read } from './controls'
import { api, formatDate, required, useRead } from './session'

const historyPaths = {
  quote:'/api/v1/quotes/{id}/history',
  commissioning:'/api/v1/commissioning/{id}/history',
  installation:'/api/v1/installations/{id}/history',
  intervention:'/api/v1/tickets/{id}/history',
} as const
type HistoryProps={kind:keyof typeof historyPaths;id:string}
const actions:Record<string,string>={
  CREATED:'Création',
  PLANNED:'Planification',
  COMPLETED:'Mise en service terminée',
  ACTIVATED:'Installation activée',
  ASSIGNED:'Affectation',
  STATUS_CHANGED:'Changement de statut',
  DETAILS_UPDATED:'Modification des informations',
}

function HistoryEntries({kind,id}:HistoryProps) {
  const source=useRead(kind+':'+id,async signal=>required((await api.GET(historyPaths[kind],{params:{path:{id}},signal})).data))
  return <Read source={source}>{events=>events.length?
    <ol>{events.map(event=><li key={event.id}><time dateTime={event.createdAt}>{formatDate(event.createdAt)}</time>{' · '}{actions[event.action ?? ''] || event.action}{event.detail && <p>{event.detail}</p>}</li>)}</ol>
    : <p>Aucun événement enregistré.</p>}</Read>
}
export function History(props:HistoryProps) {
  const [open,setOpen]=useState(false)
  return <details className="liveCard" onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>Historique</summary>
    {open&&<HistoryEntries {...props}/>}
  </details>
}
