import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, money, required, useIdentity, useRead } from './session'
import { Action, Field, Options, Read, num, val } from './controls'

export function Trade() {
  const who=useIdentity(), shops=who.shops??[], manager=who.user?.role!=='SALES'
  const [shop,setShop]=useState(shops[0]?.id??''),[page,setPage]=useState(0)
  const customers=useRead(shop,async signal=>{
    if(!shop)return []
    const rows:{id?:string;name?:string}[]=[]
    let total=1
    for(let page=0;page<total;page++){
      const result=required((await api.GET('/api/v1/customers',{signal,params:{query:{shopId:shop,page,size:100}}})).data)
      rows.push(...(result.content??[]))
      total=result.totalPages??0
    }
    return rows
  })
  const source=useRead(shop+'|'+page,async signal=>{
    if(!shop)return {kits:[],stock:[],sales:[]}
    const params={query:{shopId:shop,page}}
    const [kits,stock,sales]=await Promise.all([api.GET('/api/v1/catalog/kits',{signal}),api.GET('/api/v1/kit-trade/stock',{params,signal}),api.GET('/api/v1/kit-trade/sales',{params,signal})])
    return {kits:required(kits.data),stock:required(stock.data),sales:required(sales.data)}
  })
  return <><h1>Stock et ventes de kits</h1><div className="liveCard"><label>Shop<select value={shop} onChange={e=>{setShop(e.target.value);setPage(0)}}>{shops.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label></div><Read source={source}>{({kits,stock,sales})=><>
    {kits.filter(k=>k.available).map(k=>{const qty=stock.find(s=>s.kitId===k.id)?.quantity??0
      return <details className="liveCard" key={k.id}><summary>{k.name} · {money(k.price,k.currency)} · Stock {qty}</summary><p>{k.items?.map(i=>i.quantity+' × '+i.name).join(' · ')}</p>
        {manager&&<StockForm kitId={k.id!} shop={shop} quantity={qty} destinations={shops.filter(s=>s.id!==shop)} refresh={source.refresh}/>}
        {qty>0&&<><h2>Vente</h2><Read source={customers}>{clients=>clients.length?<Action label="Enregistrer la vente et ouvrir la mise en service" save={async d=>{
          await api.POST('/api/v1/kit-trade/sales',{body:{requestId:val(d,'request'),kitId:k.id!,shopId:shop,customerId:val(d,'customer'),quantity:num(d,'quantity'),expectedUnitPrice:k.price!}})
          source.refresh()
        }}><RequestId/><Options name="customer" label="Client" options={clients}/><Field type="number" name="quantity" label="Quantité vendue" min="1" max={qty} defaultValue={1}/></Action>:<Link to="/clients">Créer un client pour ce shop</Link>}</Read></>}</details>})}
    <section className="liveCard"><h2>Ventes du shop</h2>{!sales.length&&<p>Aucune vente.</p>}{sales.map(s=><details key={s.id}><summary>{s.customer} · {s.quantity} × {s.kitName} · {s.cancelled?'Annulée':'Solde '+money(s.balance,s.currency)}</summary><p>Payé {money(s.paid,s.currency)}</p>
      {!s.cancelled&&(s.balance??0)>0&&<Action label="Encaisser" save={async d=>{await api.POST('/api/v1/kit-trade/sales/{id}/payments',{params:{path:{id:s.id!}},body:{requestId:val(d,'request'),amount:num(d,'amount'),method:val(d,'method') as 'CASH'|'MOBILE_MONEY'|'BANK',reference:val(d,'reference')}});source.refresh()}}><RequestId/><Field label="Montant (USD)" name="amount" type="number" min=".01" step=".01" max={s.balance}/><Options label="Moyen de paiement" name="method" options={[{id:'CASH',name:'Espèces'},{id:'MOBILE_MONEY',name:'Mobile Money'},{id:'BANK',name:'Virement'}]}/><Field name="reference" label="Référence" required={false}/></Action>}
      {s.commissioningId&&<Link to={'/mise-en-service?dossier='+s.commissioningId}>Dossier de mise en service</Link>}
      {manager&&!s.cancelled&&!s.paid&&!s.commissioningId&&<Action label="Annuler et restituer au stock" save={async d=>{await api.POST('/api/v1/kit-trade/sales/{id}/cancel',{params:{path:{id:s.id!}},body:{requestId:val(d,'request'),reason:val(d,'reason')}});source.refresh()}}><RequestId/><Field label="Motif d’annulation" name="reason"/></Action>}</details>)}
      <div className="livePager"><button disabled={!page} onClick={()=>setPage(page-1)}>Précédent</button><button disabled={sales.length<25} onClick={()=>setPage(page+1)}>Suivant</button></div></section></>}</Read></>
}
function RequestId() {
  const [id]=useState(()=>crypto.randomUUID())
  return <input type="hidden" name="request" value={id}/>
}
function StockForm({kitId,shop,quantity,destinations,refresh}:{kitId:string;shop:string;quantity:number;destinations:{id?:string;name?:string}[];refresh:()=>void}) {
  const [kind,setKind]=useState<'RECEIPT'|'CORRECTION'|'TRANSFER'>('RECEIPT')
  return <><h2>Mouvement de stock</h2><Action label="Enregistrer le mouvement" save={async d=>{
    await api.POST('/api/v1/kit-trade/stock',{body:{requestId:val(d,'request'),kitId,shopId:shop,kind,quantity:num(d,'qty'),expectedStock:quantity,destinationId:val(d,'to')||undefined,note:val(d,'note')}});refresh()
  }}><RequestId/><label>Opération<select value={kind} onChange={e=>setKind(e.target.value as typeof kind)}><option value="RECEIPT">Réception</option><option value="CORRECTION">Correction</option>{!!destinations.length&&<option value="TRANSFER">Transfert</option>}</select></label><Field label={kind==='CORRECTION'?'Nouveau stock compté':'Quantité'} name="qty" type="number" min={kind==='CORRECTION'?0:1}/>
  {kind==='TRANSFER'&&<Options label="Shop destinataire" name="to" options={destinations}/>}<Field label="Motif" required={kind==='CORRECTION'} name="note"/></Action></>
}
