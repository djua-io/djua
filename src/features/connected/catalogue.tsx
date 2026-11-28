import { useState } from 'react'
import { api, money, required, useRead, useIdentity } from './session'
import { Action, Field, Options, Pager, Read, num, val } from './controls'
import { categoryLabels } from '../../shared/api/adapters'
import type { components } from '../../shared/api/client'
type Product=components['schemas']['Product']
type Kit=components['schemas']['KitDetails']
export function Catalogue() {
  const admin=useIdentity().permissions?.includes('catalog.manage'), [page,setPage]=useState(0), [archived,setArchived]=useState(false)
  const products=useRead('products'+page+archived,async signal=>required((await api.GET('/api/v1/catalog/products',{params:{query:{page,size:25,includeArchived:archived}},signal})).data))
  const kits=useRead('kits'+archived,async signal=>required((await api.GET('/api/v1/catalog/kits',{params:{query:{includeArchived:archived}},signal})).data))
  const refresh=()=>{products.refresh();kits.refresh()}
  return <><h1>Catalogue</h1><section className="liveCard"><label><input type="checkbox" checked={archived} onChange={e=>{setArchived(e.target.checked);setPage(0)}}/>Afficher les archives</label></section>
    <section className="liveCard"><h2>Produits</h2>{admin&&<details><summary>Ajouter un produit</summary><ProductForm refresh={refresh}/></details>}<Read source={products}>{rows=><>{rows.content?.map(p=><details key={p.id}><summary>{p.sku} · {p.name} · {money(p.unitPrice,p.currency)}</summary><p>{p.description}</p>{admin&&<ProductForm item={p} refresh={refresh}/>}</details>)}<Pager page={page} total={rows.totalPages??0} onChange={setPage}/></>}</Read></section>
    <section className="liveCard"><h2>Kits solaires</h2>{admin&&<KitEditor refresh={refresh}/>}<Read source={kits}>{rows=><>{rows.map(k=><details key={k.id}><summary>{k.name} · {money(k.price,k.currency)}</summary><p>{k.items?.map(i=>i.quantity+' × '+i.name).join(' · ')}</p>{admin&&<KitEditor item={k} refresh={refresh}/>}</details>)}</>}</Read></section></>
}
function ProductForm({item,refresh}:{item?:Product;refresh:()=>void}) {
  const [category,setCategory]=useState<keyof typeof categoryLabels>(item?.category??'PANEL')
  return <><Action label={item?'Enregistrer le produit':'Créer le produit'} save={async d=>{
    const body={sku:val(d,'sku'),name:val(d,'name'),brand:val(d,'brand'),description:val(d,'description'),category,unitPrice:num(d,'price'),powerWatts:val(d,'power')?num(d,'power'):undefined,capacityWh:val(d,'capacity')?num(d,'capacity'):undefined,active:d.has('active')}
    if(item?.id)await api.PUT('/api/v1/catalog/products/{id}',{params:{path:{id:item.id}},body})
    else await api.POST('/api/v1/catalog/products',{body})
    refresh()
  }}><Field name="sku" label="Référence produit" defaultValue={item?.sku}/><Field name="name" label="Nom" defaultValue={item?.name}/><Field name="brand" label="Marque" defaultValue={item?.brand} required={false}/><Field name="description" label="Description" required={false} defaultValue={item?.description}/><label>Catégorie<select value={category} onChange={e=>setCategory(e.target.value as typeof category)}>{Object.entries(categoryLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    {(category==='PANEL'||category==='INVERTER')&&<Field name="power" label="Puissance (W)" type="number" min=".01" step="any" defaultValue={item?.powerWatts}/>} {category==='BATTERY'&&<Field name="capacity" label="Capacité (Wh)" type="number" min=".01" step="any" defaultValue={item?.capacityWh}/>}
    <Field name="price" label="Prix unitaire (USD)" type="number" step=".01" min="0" defaultValue={item?.unitPrice}/><label><input type="checkbox" name="active" defaultChecked={item?.active??true}/>Actif</label></Action></>
}
function KitEditor({item,refresh}:{item?:Kit;refresh:()=>void}) {
  const [open,setOpen]=useState(false)
  return <><button type="button" onClick={()=>setOpen(!open)}>{open?'Fermer':item?'Modifier la composition':'Ajouter un kit solaire'}</button>{open&&<KitForm item={item} refresh={()=>{setOpen(false);refresh()}}/>}</>
}
function KitForm({item,refresh}:{item?:Kit;refresh:()=>void}) {
  const [lines,setLines]=useState(()=>item?.items?.map(i=>({key:crypto.randomUUID(),productId:i.productId,quantity:i.quantity}))??[{key:crypto.randomUUID(),productId:undefined,quantity:1}])
  const products=useRead('product-options',async signal=>{
    const all:Product[]=[];let page=0,total=1
    while(page<total){const rows=required((await api.GET('/api/v1/catalog/products',{params:{query:{page:page++,size:100}},signal})).data);all.push(...rows.content??[]);total=rows.totalPages??0}
    return all
  })
  return <Read source={products}>{options=><Action label="Enregistrer le kit" save={async d=>{
    const body={name:val(d,'name'),active:d.has('active'),items:lines.map(l=>({productId:val(d,l.key),quantity:num(d,l.key+'qty')}))}
    if(item?.id)await api.PUT('/api/v1/catalog/kits/{id}',{params:{path:{id:item.id}},body})
    else await api.POST('/api/v1/catalog/kits',{body})
    refresh()
  }}><Field name="name" label="Nom du kit" defaultValue={item?.name}/><label><input type="checkbox" name="active" defaultChecked={item?.active??true}/>Actif</label>{lines.map(l=><div className="liveToolbar" key={l.key}><Options label="Produit" name={l.key} options={options} initial={l.productId}/><Field label="Quantité" name={l.key+'qty'} type="number" defaultValue={l.quantity} min="1"/><button type="button" disabled={lines.length<=1} onClick={()=>setLines(lines.filter(i=>i.key!==l.key))}>Retirer</button></div>)}<button type="button" onClick={()=>setLines([...lines,{key:crypto.randomUUID(),productId:undefined,quantity:1}])}>Ajouter un composant</button></Action>}</Read>
}
