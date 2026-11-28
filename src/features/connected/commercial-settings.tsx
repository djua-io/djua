import { Action, Facts, Field, Read, num } from './controls'
import { api, required, useIdentity, useRead } from './session'

export function CommercialSettings() {
  const {user}=useIdentity()
  const source=useRead('commercial-policy',async signal=>required((await api.GET('/api/v1/settings/commercial',{signal})).data))
  return <section className="liveCard">
    <h2>Conditions des nouveaux devis</h2>
    <Read source={source}>{policy=>user?.role === 'ADMIN' ? <Action label="Publier les conditions" save={async data=>{
      await api.PUT('/api/v1/settings/commercial',{body:{
        revision:required(policy.revision),months:num(data,'months'),depositPercent:num(data,'depositPercent'),
        minimumDeposit:num(data,'minimumDeposit'),annualInterest:num(data,'annualInterest'),
        installationFee:num(data,'installationFee'),deliveryFee:num(data,'deliveryFee'),vat:num(data,'vat'),
        pricesIncludeVat:data.has('pricesIncludeVat'),
      }})
      source.refresh()
    }}>
      <Field label="Durée en mois" name="months" type="number" min="1" max="120" defaultValue={policy.months}/>
      <Field label="Apport (%)" name="depositPercent" type="number" min="0" max="100" step=".01" defaultValue={policy.depositPercent}/>
      <Field label="Apport minimum (USD)" name="minimumDeposit" type="number" min="0" step=".01" defaultValue={policy.minimumDeposit}/>
      <Field label="Intérêt annuel (%)" name="annualInterest" type="number" min="0" max="100" step=".01" defaultValue={policy.annualInterest}/>
      <Field label="Installation (USD)" name="installationFee" type="number" min="0" step=".01" defaultValue={policy.installationFee}/>
      <Field label="Livraison (USD)" name="deliveryFee" type="number" min="0" step=".01" defaultValue={policy.deliveryFee}/>
      <Field label="TVA (%)" name="vat" type="number" min="0" max="100" step=".01" defaultValue={policy.vat}/>
      <label><input type="checkbox" name="pricesIncludeVat" defaultChecked={policy.pricesIncludeVat}/> Prix TVA comprise</label>
    </Action> : <Facts pairs={[[ 'Durée en mois',policy.months ],[ 'Apport (%)',policy.depositPercent ],[ 'Intérêt annuel (%)',policy.annualInterest ],[ 'TVA (%)',policy.vat ]]}/>}</Read>
  </section>
}
