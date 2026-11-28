import { useState } from 'react'
import { api, required, useIdentity, useRead } from './session'
import { Action, Field, Options, Read, val } from './controls'
import { CommercialSettings } from './commercial-settings'
import { OrganizationSettings } from './onboarding'
import type { components } from '../../shared/api/client'

const staffRoles=[{id:'SALES',name:'Commercial'},{id:'TECHNICIAN',name:'Technicien'}]
const installationSkills=[
  ['installation','Installation'],['production','Production'],['consumption','Consommation'],
  ['communication','Communication'],['integrity','Intégrité'],['battery','Batterie'],
]

export function Directory() {
  const who=useIdentity(), admin=who.user?.role==='ADMIN'
  const invitations=who.features?.userInvitations===true
  const [notice,setNotice]=useState('')
  const source=useRead('directory',async signal=>{
    const [shops,users]=await Promise.all([api.GET('/api/v1/shops',{signal}),api.GET('/api/v1/users',{signal})])
    return {shops:required(shops.data),users:required(users.data)}
  })
  return <><h1>Shops et équipe</h1><Read source={source}>{({shops,users})=><>
    {admin&&<section className="liveCard"><h2>Nouveau shop</h2><Action label="Créer le shop" save={async d=>{
      await api.POST('/api/v1/shops',{body:{name:val(d,'name'),city:val(d,'city'),province:val(d,'province')}})
      window.dispatchEvent(new Event('djua-directory-updated'))
      source.refresh()
    }}><Field label="Nom" name="name"/><Field label="Ville" name="city"/><Field label="Province" name="province"/></Action></section>}
    {shops.map(s=><details key={s.id} className="liveCard"><summary>{s.name} · {s.city}</summary><Action label="Enregistrer la fiche" save={async d=>{await api.PUT('/api/v1/shops/{id}',{params:{path:{id:s.id!}},body:{version:s.version,name:val(d,'name'),city:val(d,'city'),province:val(d,'province'),address:val(d,'address'),phone:val(d,'phone'),openingHours:val(d,'hours')}});source.refresh()}}><Field label="Nom" name="name" defaultValue={s.name}/><Field label="Ville" name="city" defaultValue={s.city}/><Field label="Province" name="province" defaultValue={s.province}/><Field label="Adresse" name="address" required={false} defaultValue={s.address}/><Field label="Téléphone" name="phone" required={false} defaultValue={s.phone}/><Field label="Horaires" name="hours" required={false} defaultValue={s.openingHours}/></Action></details>)}
    <section className="liveCard"><h2>Équipe</h2><table className="liveTable"><thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Shop</th><th>Compte</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{shops.find(s=>s.id===u.shopId)?.name??'Organisation'}</td><td>{u.active?'Actif':'Inactif'}</td></tr>)}</tbody></table></section>
    {notice&&<p role="status">{notice}</p>}
    {invitations&&who.permissions?.includes('directory.invite')&&shops.length>0&&<InviteMember shops={shops} admin={admin} onInvited={email=>{
      setNotice('Invitation mise en file d’envoi pour '+email)
      source.refresh()
    }}/>}
    {!invitations&&admin&&shops.length>0&&<InviteMember shops={shops} admin={admin} manual onInvited={()=>source.refresh()}/>}
    </>}</Read></>
}
function InviteMember({shops,admin,manual=false,onInvited}:{
  shops:components['schemas']['Shop'][];admin:boolean;manual?:boolean;onInvited:(email:string)=>void
}) {
  const [role,setRole]=useState<'SALES'|'TECHNICIAN'|'SHOP_MANAGER'>('SALES')
  return <section className="liveCard"><h2>{manual?'Nouveau compte':'Inviter un membre'}</h2>
    <Action label={manual?'Créer le compte':'Envoyer l’invitation'} save={async fields=>{
      const body={
        name:val(fields,'name'),email:val(fields,'email'),role,shopId:val(fields,'shop'),
        zones:val(fields,'zones').split(',').map(s=>s.trim()).filter(Boolean),skills:fields.getAll('skill').map(String),
      }
      if (manual) await api.POST('/api/v1/users',{body:{...body,password:String(fields.get('password'))}})
      else await api.POST('/api/v1/invitations',{body})
      onInvited(body.email)
    }}><Field name="name" label="Nom complet"/><Field name="email" label="E-mail" type="email"/>
      <label>Rôle<select value={role} onChange={e=>setRole(e.target.value as typeof role)}>
        {(admin?[...staffRoles,{id:'SHOP_MANAGER',name:'Responsable de shop'}]:staffRoles).map(option=><option key={option.id} value={option.id}>{option.name}</option>)}
      </select></label>
      <Options name="shop" label="Shop" options={shops} initial={shops.length===1?shops[0]?.id:undefined}/>
      {manual&&<Field label="Mot de passe initial" type="password" autoComplete="new-password" minLength={15} name="password"/>}
      {role==='TECHNICIAN'&&<><Field name="zones" label="Zones desservies, séparées par une virgule"/>
        {installationSkills.map(([key,label])=><label key={key}><input type="checkbox" name="skill" value={key}/>{label}</label>)}
      </>}
    </Action>
  </section>
}
export function Account({logout}:{logout:()=>void}) {
  const who=useIdentity()
  return <><h1>Mon compte</h1><section className="liveCard"><h2>{who.user?.name}</h2><p>{who.user?.email}</p><Action label="Changer le mot de passe" save={async d=>{
    if(d.get('new')!==d.get('confirm'))throw new Error('Les mots de passe ne correspondent pas.')
    await api.POST('/api/v1/auth/password',{body:{currentPassword:String(d.get('old')),newPassword:String(d.get('new'))}});logout()
  }}><Field label="Mot de passe actuel" name="old" autoComplete="current-password" type="password"/><Field label="Nouveau mot de passe" name="new" autoComplete="new-password" type="password" minLength={15}/><Field label="Confirmer" name="confirm" type="password" minLength={15} autoComplete="new-password"/></Action></section>
  {who.features?.organizationSettings && who.user?.role==='ADMIN' && <OrganizationSettings/>}
  {who.features?.commercialPolicy && who.permissions?.includes('quotes.create') && <CommercialSettings/>}</>
}
export function Notifications() {
  const [page,setPage]=useState(0)
  const source=useRead('notifications'+page,async signal=>required((await api.GET('/api/v1/notifications',{params:{query:{page}},signal})).data))
  return <><h1>Notifications</h1><section className="liveCard"><Read source={source}>{rows=><>{!rows.content?.length&&<p>Aucune notification.</p>}{rows.content?.map(n=><article key={n.id}><p>{n.message}</p>{!n.readAt&&<Action label="Marquer comme lue" save={async()=>{await api.POST('/api/v1/notifications/{id}/read',{params:{path:{id:n.id!}}});source.refresh()}}/>}</article>)}<button disabled={!page} onClick={()=>setPage(page-1)}>Précédent</button><button disabled={page+1>=(rows.totalPages??0)} onClick={()=>setPage(page+1)}>Suivant</button></>}</Read></section></>
}
