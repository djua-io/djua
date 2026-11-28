import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../../shared/ui'
import { Action, Facts, Field, Options, Read, val, type Choice } from './controls'
import { api, formatDate, money, required, useIdentity, useRead } from './session'

export function PlatformOrganizations() {
  const who=useIdentity()
  const source=useRead('organizations',async signal=>required((await api.GET('/api/v1/platform/organizations',{signal})).data))
  return <>
    <h1>Organisations Djúa</h1>
    <section className="liveCard"><h2>Nouvelle organisation</h2>
      {who.features?.userInvitations ? <Action label="Créer et inviter" save={async form=>{
        await api.POST('/api/v1/platform/organizations',{body:{name:val(form,'name'),adminName:val(form,'admin'),email:val(form,'email')}})
        source.refresh()
      }}><Field label="Nom de l’organisation" name="name"/><Field label="Nom de l’administrateur" name="admin"/>
        <Field label="E-mail de l’administrateur" name="email" type="email"/></Action> : <p role="status">Configurez la livraison des invitations pour créer une organisation.</p>}
    </section>
    <section className="liveCard"><h2>Organisations créées</h2><Read source={source}>{rows=>
      rows.length?<ul>{rows.map(row=><li key={row.id}>{row.name}</li>)}</ul>:<p>Aucune organisation.</p>
    }</Read></section>
  </>
}
export function OrganizationProfile(){
  const source=useRead('organization-profile',async signal=>required((await api.GET('/api/v1/organization/profile',{signal})).data))
  return <section className="liveCard"><h2>Fiche de l’organisation</h2><Read source={source}>{profile=>
    <Action label="Enregistrer le nom" save={async form=>{
      await api.PUT('/api/v1/organization/profile',{body:{name:val(form,'name')}})
      source.refresh()
    }}><Field label="Nom public" name="name" defaultValue={profile.name}/></Action>
  }</Read></section>
}
export function StaffInvitation({shops,orgAdmin,refresh}:{shops:Choice[];orgAdmin:boolean;refresh:()=>void}) {
  const [role,setRole]=useState<'SHOP_MANAGER'|'SALES'|'TECHNICIAN'>(orgAdmin?'SHOP_MANAGER':'TECHNICIAN')
  const skills=['installation','production','consumption','communication','integrity','battery']
  return <section className="liveCard"><h2>Inviter un membre</h2>
    {shops.length ? <Action label="Envoyer l’invitation" save={async form=>{
      await api.POST('/api/v1/staff-invitations',{body:{name:val(form,'name'),email:val(form,'email'),role,
        shopId:val(form,'shop'),zones:val(form,'zones').split(',').map(z=>z.trim()).filter(Boolean),skills:form.getAll('skill').map(String)}})
      refresh()
    }}>
      <Field label="Nom complet" name="name"/><Field label="Adresse e-mail" name="email" type="email"/>
      <label>Rôle<select value={role} onChange={event=>setRole(event.target.value as typeof role)}>
        {orgAdmin&&<option value="SHOP_MANAGER">Responsable de shop</option>}<option value="TECHNICIAN">Technicien</option>
        <option value="SALES">Commercial</option></select></label>
      <Options label="Shop" name="shop" options={shops} initial={shops.length===1?shops[0].id:undefined}/>
      {role==='TECHNICIAN'&&<><Field label="Communes desservies, séparées par une virgule" name="zones" placeholder="Gombe, Limete"/>
        {skills.map(skill=><label key={skill}><input type="checkbox" name="skill" value={skill} defaultChecked={skill==='installation'}/>{skill}</label>)}</>}
    </Action>:<p>Créez le shop avant d’inviter son responsable.</p>}
  </section>
}
export function ActivationPage(){
  const token=useLocation().hash.slice(1), navigate=useNavigate()
  return <main className="liveApp liveLogin"><section><h1>Activer mon compte Djúa</h1>
    {token?<Action label="Activer le compte" save={async form=>{
      const password=String(form.get('password'))
      if(password!==form.get('confirm'))throw new Error('Les mots de passe ne correspondent pas.')
      await api.POST('/api/v1/auth/activate',{body:{token,password}})
      navigate('/connexion',{replace:true,state:{activated:true}})
    }}><Field label="Nouveau mot de passe" type="password" name="password" minLength={15} maxLength={72} autoComplete="new-password"/>
      <Field label="Confirmer le mot de passe" type="password" name="confirm" minLength={15} maxLength={72} autoComplete="new-password"/>
    </Action>:<p role="alert">Ouvrez le lien d’activation reçu par e-mail.</p>}
    <Link to="/connexion">Connexion</Link>
  </section></main>
}
export function CustomerQuotePage() {
  const token=useLocation().hash.slice(1), navigate=useNavigate(), [accepted,setAccepted]=useState('')
  const resource=useRead(token,async signal=>token?required((await api.POST('/api/v1/public/quotes/review',{signal,body:{token}})).data):null)
  return <main className="liveApp"><div className="liveBody">
    {accepted?<section className="liveCard"><h1>Devis accepté</h1><p>Votre accord pour le devis {accepted} est enregistré. L’équipe prendra contact pour la mise en service.</p></section>:
      <Read source={resource}>{quote=>quote?<section className="liveCard liveQuoteDocument">
        <h2>{quote.organization}</h2><h1>Devis {quote.reference}</h1>
        <Facts pairs={[[ 'Client',quote.customer ],[ 'Kit',quote.kitName ],[ 'Valable jusqu’au',formatDate(quote.validUntil) ],[ 'Total',money(quote.amount,quote.currency) ]]}/>
        {quote.sizing&&<><h3>Dimensionnement</h3><Facts pairs={[[ 'Énergie quotidienne (Wh)',quote.sizing.dailyWh ],
          [ 'Puissance solaire requise (W)',quote.sizing.requiredPvWatts ],[ 'Stockage requis (Wh)',quote.sizing.requiredBatteryWh ],
          [ 'Puissance d’onduleur requise (W)',quote.sizing.requiredInverterWatts ]]}/></>}
        <table className="liveTable"><thead><tr><th>Produit</th><th>Quantité</th><th>Montant</th></tr></thead>
          <tbody>{quote.items?.map((item,index)=><tr key={index}><td>{item.name}</td><td>{item.quantity}</td><td>{money(item.lineTotal,quote.currency)}</td></tr>)}</tbody></table>
        {quote.terms?.paymentMode==='MONTHLY'&&<Facts pairs={[[ 'Apport',money(quote.terms.deposit,quote.currency) ],
          [ 'Nombre de mois',quote.terms.months ],[ 'Mensualité',money(quote.terms.monthly,quote.currency) ],
          [ 'Dernier versement',money(quote.terms.lastPayment,quote.currency) ]]}/>}
        <div className="liveActions"><Button secondary onClick={()=>window.print()}>Imprimer</Button>
          <Action label="Accepter le devis" save={async ()=>{
            const result=required((await api.POST('/api/v1/public/quotes/accept',{body:{token}})).data)
            setAccepted(result.reference??quote.reference??'')
            navigate('/devis-client',{replace:true})
          }}><label><input required type="checkbox"/>J’accepte le devis et ses conditions.</label></Action></div>
      </section>:<p role="alert">Ouvrez le lien du devis reçu par e-mail.</p>}</Read>}
  </div></main>
}
