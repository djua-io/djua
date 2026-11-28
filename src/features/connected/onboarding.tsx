import { Link, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { Action, Facts, Field, Read, val } from './controls'
import { api, formatDate, money, required, useIdentity, useRead } from './session'

export function Organizations({logout}:{logout:()=>void}) {
  const workspace=useIdentity()
  const source=useRead('organizations',async signal=>required((await api.GET('/api/v1/platform/organizations',{signal})).data))
  return <div className="liveApp"><header className="liveTop"><b>Équipe Djúa</b><button type="button" onClick={logout}>Déconnexion</button></header>
    <main className="liveBody"><h1>Organisations</h1>
      <section className="liveCard"><h2>Créer une organisation</h2>
        {workspace.features?.outboundMessaging ? <Action label="Créer et inviter" save={async fields=>{
          await api.POST('/api/v1/platform/organizations',{body:{
            name:val(fields,'name'),adminName:val(fields,'adminName'),adminEmail:val(fields,'adminEmail'),
          }})
          source.refresh()
        }}><Field label="Nom de l’organisation" name="name"/><Field label="Nom du premier administrateur" name="adminName"/>
          <Field label="E-mail de l’administrateur" name="adminEmail" type="email"/></Action>
        : <p>Configurez l’envoi d’e-mails pour pouvoir inviter un administrateur.</p>}
      </section>
      <section className="liveCard"><h2>Organisations créées</h2><Read source={source}>{organizations=>
        organizations.length?<ul>{organizations.map(org=><li key={org.id}>{org.name}</li>)}</ul>:<p>Aucune organisation.</p>
      }</Read></section>
    </main>
  </div>
}

function useLinkToken() {
  const {hash}=useLocation()
  const token=hash.slice(1)
  return /^[A-Za-z0-9_-]{43}$/.test(token)?token:undefined
}

export function ActivateInvitation() {
  const token=useLinkToken()
  const [activatedToken,setActivatedToken]=useState<string>()
  return <main className="liveApp liveLogin"><section><div className="liveBrand">Djúa</div><h1>Activer votre compte</h1>
    {token && activatedToken===token ? <p>Votre compte est prêt. <Link to="/connexion" replace>Se connecter</Link></p>
      : token ? <Action key={token} label="Activer mon compte" save={async fields=>{
        const password=String(fields.get('password'))
        if (password!==fields.get('confirm')) throw new Error('Les mots de passe ne correspondent pas.')
        await api.POST('/api/v1/public/invitations/activate',{body:{token,password}})
        setActivatedToken(token)
      }}><Field label="Nouveau mot de passe" name="password" type="password" minLength={15} maxLength={72} autoComplete="new-password"/>
        <Field label="Confirmer le mot de passe" name="confirm" type="password" minLength={15} maxLength={72} autoComplete="new-password"/></Action>
      : <p role="alert">Lien d’invitation incomplet.</p>}
  </section></main>
}

export function CustomerQuote() {
  const token=useLinkToken()
  const source=useRead(token??'',async signal=>token
    ? required((await api.POST('/api/v1/public/quote/view',{body:{token},signal})).data)
    : null)
  return <main className="liveApp"><div className="liveBody"><Read source={source}>{quote=>{
    if(!quote || !token)return <p role="alert">Lien de devis incomplet.</p>
    return <section className="liveCard liveQuoteDocument"><h2>Orange Énergie</h2><h1>Devis {quote.reference}</h1>
      <Facts pairs={[
        ['Valable jusqu’au',formatDate(quote.validUntil)],['Système recommandé',quote.kitName],
        ['Champ solaire (Wc)',quote.pvWatts],['Batterie (Wh)',quote.batteryWh],['Onduleur (W)',quote.inverterWatts],
        ['Montant total',money(quote.terms?.total,quote.currency)],
      ]}/>
      {quote.terms?.paymentMode==='MONTHLY'&&<Facts pairs={[
        ['Apport',money(quote.terms.deposit,quote.currency)],['Durée (mois)',quote.terms.months],
        ['Mensualité',money(quote.terms.monthly,quote.currency)],['Dernier versement',money(quote.terms.lastPayment,quote.currency)],
      ]}/>}
      <table className="liveTable"><thead><tr><th>Équipement</th><th>Quantité</th><th>Prix unitaire</th><th>Total</th></tr></thead>
        <tbody>{quote.items?.map((item,index)=><tr key={index}><td>{item.name}</td><td>{item.quantity}</td>
          <td>{money(item.unitPrice,quote.currency)}</td><td>{money(item.lineTotal,quote.currency)}</td></tr>)}</tbody>
      </table>
      {quote.accepted?<p role="status">Votre acceptation est enregistrée. L’équipe vous contactera pour la mise en service.</p>
        :<Action label="Accepter le devis" save={async()=>{
          await api.POST('/api/v1/public/quote/accept',{body:{token}})
          source.refresh()
        }}><label><input type="checkbox" required name="confirm"/> J’accepte le devis et les conditions de règlement affichées.</label></Action>}
    </section>
  }}</Read></div></main>
}

export function OrganizationSettings() {
  const source=useRead('organization',async signal=>required((await api.GET('/api/v1/organization',{signal})).data))
  return <section className="liveCard"><h2>Informations de l’organisation</h2>
    <Read source={source}>{org=><Action label="Enregistrer l’organisation" save={async fields=>{
      await api.PUT('/api/v1/organization',{body:{
        name:val(fields,'name'),contactEmail:val(fields,'email'),phone:val(fields,'phone'),address:val(fields,'address'),version:org.version,
      }})
      source.refresh()
    }}><Field label="Nom de l’organisation" name="name" defaultValue={org.name}/>
      <Field label="E-mail de contact" name="email" type="email" defaultValue={org.contactEmail} required={false}/>
      <Field label="Téléphone de contact" name="phone" defaultValue={org.phone} required={false}/>
      <Field label="Adresse de l’organisation" name="address" defaultValue={org.address} required={false}/>
    </Action>}</Read>
  </section>
}
