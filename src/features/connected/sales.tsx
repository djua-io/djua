import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '../../shared/ui'
import { customerPayload, sizingPayload, quoteLabels } from '../../shared/api/adapters'
import { api, formatDate, money, required, useIdentity, useRead } from './session'
import { Action, Facts, Field, Options, Pager, Read, num, val } from './controls'
import { History } from './history'

export function Customers() {
  const who=useIdentity(), nav=useNavigate(), [page,setPage]=useState(0)
  const list=useRead('customers'+page,async signal=>required((await api.GET('/api/v1/customers',{params:{query:{page,size:20}},signal})).data))
  return <><h1>Clients</h1><section className="liveCard"><h2>Nouveau client</h2><Action label="Créer le client" save={async d=>{
    const budget=val(d,'budget')
    const siteType=val(d,'siteType') as 'HOME'|'RESIDENCE'|'BUSINESS'|''
    const payload=customerPayload({
      firstName:val(d,'first'),lastName:val(d,'last'),postName:val(d,'postName'),phone:val(d,'phone'),email:val(d,'email'),
      commune:val(d,'zone'),neighborhood:val(d,'neighborhood')||undefined,address:val(d,'address'),
      budget:budget?{amount:Number(budget),frequency:'monthly'}:undefined,
    },{shopId:val(d,'shop')||undefined,siteType:siteType||undefined})
    const row=required((await api.POST('/api/v1/customers',{body:payload})).data)
    nav('/dimensionnements/nouveau?client='+row.id)
  }}><Field label="Prénom" name="first"/><Field label="Nom" name="last"/><Field label="Postnom" name="postName" required={false}/><Field label="Téléphone ou mobile" name="phone" required={false}/><Field label="E-mail" name="email" type="email" required={false}/><Field label="Adresse" name="address"/><Field label="Commune / zone" name="zone"/>
    <Field label="Quartier" name="neighborhood" required={false}/>
    <Options label="Type de site" name="siteType" optional options={[{id:'HOME',name:'Maison'},{id:'RESIDENCE',name:'Résidence'},{id:'BUSINESS',name:'Commerce'}]}/>
    <Field label="Budget mensuel (USD)" name="budget" type="number" min="0" step=".01" required={false}/>
    {who.user?.role==='ADMIN' && <Options name="shop" label="Shop" options={who.shops??[]}/>}</Action></section>
    <section className="liveCard"><Read source={list}>{rows=><><table className="liveTable"><thead><tr><th>Client</th><th>Commune</th><th>Téléphone</th><th></th></tr></thead><tbody>{rows.content?.map(r=><tr key={r.id}><td>{r.name}</td><td>{r.zone}</td><td>{r.phone}</td><td><Link to={'/dimensionnements/nouveau?client='+r.id}>Dimensionner</Link></td></tr>)}</tbody></table>{!rows.content?.length&&<p>Aucun client.</p>}<Pager page={page} total={rows.totalPages??0} onChange={setPage}/></>}</Read></section></>
}

export function SizingList() {
  const [page,setPage]=useState(0)
  const source=useRead('sizing'+page,async signal=>required((await api.GET('/api/v1/sizing',{params:{query:{page,size:20}},signal})).data))
  return <><h1>Dimensionnements</h1><section className="liveCard"><Link to="/clients">Choisir ou créer un client</Link><Read source={source}>{data=><><table className="liveTable"><thead><tr><th>Client</th><th>Date</th><th>Recommandation</th></tr></thead><tbody>{data.content?.map(r=><tr key={r.id}><td><Link to={'/dimensionnements/'+r.id}>{r.customerName}</Link></td><td>{formatDate(r.createdAt)}</td><td>{r.recommendedKitId?'Kit disponible':'À étudier'}</td></tr>)}</tbody></table>{!data.content?.length&&<p>Aucun dimensionnement enregistré.</p>}<Pager page={page} total={data.totalPages??0} onChange={setPage}/></>}</Read></section></>
}
export function SizeCustomer() {
  const [q]=useSearchParams(), id=q.get('client')??'', nav=useNavigate()
  const client=useRead(id,async signal=>required((await api.GET('/api/v1/customers/{id}',{params:{path:{id}},signal})).data))
  const [loads,setLoads]=useState([crypto.randomUUID()])
  if(!id)return <><h1>Nouveau dimensionnement</h1><Link to="/clients">Choisir un client</Link></>
  return <><h1>Nouveau dimensionnement</h1><section className="liveCard"><Read source={client}>{c=><><h2>{c.name}</h2><Action label="Calculer le besoin" save={async d=>{
    const payload=sizingPayload(id,loads.map(key=>({name:val(d,key+'name'),watts:num(d,key+'watts'),hours:num(d,key+'hours'),quantity:num(d,key+'qty')})))
    const row=required((await api.POST('/api/v1/sizing',{body:payload})).data)
    nav('/dimensionnements/'+row.id)
  }}>{loads.map(key=><div className="liveToolbar" key={key}><Field label="Appareil" name={key+'name'}/><Field label="Puissance (W)" name={key+'watts'} type="number" min=".01" step="any"/><Field label="Heures par jour" name={key+'hours'} type="number" min=".01" max="24" step=".01"/><Field label="Quantité" name={key+'qty'} type="number" defaultValue={1} min="1"/><Button type="button" secondary aria-label="Retirer cet appareil" disabled={loads.length===1} onClick={()=>setLoads(old=>old.filter(k=>key!==k))}><Trash2 size={16}/></Button></div>)}<Button type="button" secondary disabled={loads.length>=100} onClick={()=>setLoads(old=>[...old,crypto.randomUUID()])}><Plus size={15}/>Ajouter un appareil</Button></Action></>}</Read></section></>
}
export function SizingDetail() {
  const id=useParams().id!, nav=useNavigate()
  const who=useIdentity()
  const source=useRead(id,async signal=>{
    const row=required((await api.GET('/api/v1/sizing/{id}',{params:{path:{id}},signal})).data)
    const kit=row.recommendedKitId ? (await api.GET('/api/v1/catalog/kits/{id}',{params:{path:{id:row.recommendedKitId}},signal})).data : undefined
    const policy=who.features?.commercialPolicy ? required((await api.GET('/api/v1/settings/commercial',{signal})).data) : undefined
    return {row,kit,policy}
  })
  return <><h1>Recommandation</h1><section className="liveCard"><Read source={source}>{({row,kit,policy})=><><Facts pairs={[
    ['Énergie quotidienne (Wh)',row.snapshot?.result?.dailyWh],['Puissance solaire requise (W)',row.snapshot?.result?.requiredPvWatts],['Batterie requise (Wh)',row.snapshot?.result?.requiredBatteryWh],['Kit',kit?.name??'Aucun kit compatible'],['Prix',money(kit?.price,kit?.currency)]]}/>
    {row.recommendedKitId&&<Action label="Créer le devis" save={async d=>{
      const paymentMode=val(d,'paymentMode')==='MONTHLY'?'MONTHLY':'CASH'
      const quote=required((await api.POST('/api/v1/quotes',{body:{
        sizingId:id,kitId:row.recommendedKitId!,validUntil:val(d,'date'),
        ...(policy && {paymentMode,policyRevision:policy.revision}),
      }})).data)
      nav('/devis/'+quote.id)
    }}><Field label="Valable jusqu’au" name="date" type="date"/>{policy && <Options label="Mode de règlement" name="paymentMode" initial="CASH" options={[{id:'CASH',name:'Comptant'},{id:'MONTHLY',name:'Mensuel · '+policy.months+' mois'}]}/>}</Action>}</>}</Read></section></>
}
export function QuoteDetail() {
  const id=useParams().id!, nav=useNavigate()
  const who=useIdentity(), [queued,setQueued]=useState(false)
  const source=useRead(id,async signal=>required((await api.GET('/api/v1/workspace/quotes/{id}',{params:{path:{id}},signal})).data))
  return <Read source={source}>{r=>{
    const steps:Record<string,(keyof typeof quoteLabels)[]>={DRAFT:['FINALIZED'],FINALIZED:['SHARED','EXPIRED'],SHARED:['ACCEPTED','REFUSED','EXPIRED']}
    const email=who.features?.quoteEmail
    const next=(steps[r.displayStatus??'']??[]).filter(status=>!email||status!=='SHARED')
    return <><section className="liveCard liveQuoteDocument"><h2>Orange Énergie</h2><h1>Devis {r.reference}</h1><Facts pairs={[['Client',r.customer?.name],['Adresse',r.customer?.address],['Statut',r.displayStatus&&quoteLabels[r.displayStatus]],['Validité',formatDate(r.validUntil)],['Total',money(r.amount,r.currency)]]}/>
    {r.terms?.paymentMode==='MONTHLY'&&<Facts pairs={[
      ['Total au comptant',money(r.terms.cashTotal,r.currency)],['Apport',money(r.terms.deposit,r.currency)],
      ['Mensualités',r.terms.months],['Mensualité',money(r.terms.monthly,r.currency)],['Dernier versement',money(r.terms.lastPayment,r.currency)],
    ]}/>}
    <table className="liveTable"><thead><tr><th>Produit</th><th>Quantité</th><th>Prix unitaire</th><th>Montant</th></tr></thead><tbody>{r.items?.map(i=><tr key={i.productId}><td>{i.name}</td><td>{i.quantity}</td><td>{money(i.unitPrice,r.currency)}</td><td>{money(i.lineTotal,r.currency)}</td></tr>)}</tbody></table>
    <div className="liveActions"><Button secondary onClick={()=>window.print()}>Imprimer le devis</Button>{next.map(status=><Action key={status} label={quoteLabels[status]} save={async()=>{await api.POST('/api/v1/quotes/{id}/status',{params:{path:{id}},body:{status}});source.refresh()}}/>)}
    {email&&(r.displayStatus==='FINALIZED'||r.displayStatus==='SHARED')&&<Action label={r.status==='SHARED'?'Renvoyer au client':'Envoyer au client'} save={async()=>{
      await api.POST('/api/v1/quotes/{id}/send',{params:{path:{id}}})
      setQueued(true)
      source.refresh()
    }}/>}
    {queued&&<p role="status">E-mail ajouté à la file d’envoi.</p>}
    {r.status==='ACCEPTED'&&<Action label="Ouvrir la mise en service" save={async()=>{
      const c=required((await api.POST('/api/v1/commissioning',{body:{quoteId:id}})).data);nav('/mise-en-service?dossier='+c.record?.id)
    }}/>}</div></section><History kind="quote" id={id}/></>
  }}</Read>
}
