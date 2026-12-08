import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, UserRound } from 'lucide-react'
import { Button, DetailLayout, Page } from '../../../shared/ui'
import { sizingDraftStorage } from '../../../features/access/workspace'
import { kinshasaCommunes } from '../../../domain/commissioning-address'
import { sizingCustomerError, type SizingCustomerContext } from '../../../domain/sizing-customer'
import { SizingCustomerRecap } from './SizingCustomerRecap'
import { readSizingFlow, sizingNeedsPath, sizingSitePath } from '../sizing-flow'
import './customer-details.css'

export const SIZING_CUSTOMER_CONTEXT_KEY = 'djua-sizing-customer-context-v1'

/** Minimal customer information collected before preparing a recommendation. */
export function SizingCustomerDetailsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const flow = readSizingFlow(location.search)
  const buildingFlow = flow === 'building'
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [postName, setPostName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [commune, setCommune] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [budget, setBudget] = useState('')
  const [error, setError] = useState('')
  const continueToRecommendation = () => {
    const customer: SizingCustomerContext = {
      firstName: firstName.trim(), lastName: lastName.trim(), postName: postName.trim(),
      phone: phone.trim(), email: email.trim(), commune, neighborhood: neighborhood.trim(),
      address: [neighborhood.trim(), commune].filter(Boolean).join(', '),
      locationLabel: [neighborhood.trim(), commune].filter(Boolean).join(', '),
      ...(Number(budget) > 0 ? { budget: { amount: Number(budget), frequency: 'monthly' as const } } : {}),
    }
    const issue = sizingCustomerError(customer)
    if (issue) { setError(issue); return }
    sizingDraftStorage.set(SIZING_CUSTOMER_CONTEXT_KEY, customer)
    navigate('/dimensionnements/nouveau/recommandation' + (buildingFlow ? '?flow=building' : ''))
  }

  return <Page className="sizingCustomerDetailsPage" title="Coordonnées du client" sub="Renseignez l’identité, le contact et le budget mensuel du client pour préparer sa recommandation.">
    <DetailLayout sidebarLabel="Récapitulatif des besoins et météo" sidebar={<SizingCustomerRecap commune={commune} neighborhood={neighborhood} backRoute={sizingNeedsPath(flow)} buildingFlow={buildingFlow} />}>
      <form className="sizingCustomerDetailsCard" onSubmit={event => { event.preventDefault(); continueToRecommendation() }}>
        <header><h2>Informations du client</h2><p>Ces informations accompagneront le devis et la préparation de l’installation.</p></header>
        <section className="sizingCustomerContactSection" aria-labelledby="customer-contact-title">
          <h3 id="customer-contact-title"><UserRound size={19} />Contact du client</h3>
          <div className="sizingCustomerContactGrid">
            <label>Nom <em>*</em><input required value={lastName} onChange={event => setLastName(event.target.value)} autoComplete="family-name" /></label>
            <label>Postnom <small>(facultatif)</small><input value={postName} onChange={event => setPostName(event.target.value)} autoComplete="additional-name" /></label>
            <label>Prénom <em>*</em><input required value={firstName} onChange={event => setFirstName(event.target.value)} autoComplete="given-name" /></label>
          </div>
          <p className="sizingCustomerContactHint">Renseignez au moins un contact : téléphone ou e-mail.</p>
          <div className="sizingCustomerContactGrid">
            <label>Numéro de téléphone<input type="tel" value={phone} onChange={event => setPhone(event.target.value)} autoComplete="tel" placeholder="Ex. : +243 81 234 5678" /></label>
            <label>Adresse e-mail<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" placeholder="Ex. : client@exemple.com" /></label>
            <label>Commune <em>*</em><select required value={commune} onChange={event => setCommune(event.target.value)} autoComplete="address-level2"><option value="">Sélectionner une commune</option>{kinshasaCommunes.map(value => <option key={value}>{value}</option>)}</select></label>
            <label>Quartier <em>*</em><input required value={neighborhood} onChange={event => setNeighborhood(event.target.value)} autoComplete="address-level3" placeholder="Nom du quartier" /></label>
            <label className="sizingCustomerBudgetField">Budget maximum mensuel <small>(facultatif)</small><span className="sizingCustomerBudgetControl"><input value={budget} onChange={event => setBudget(event.target.value)} inputMode="decimal" type="number" min="0" step="0.01" placeholder="Ex. : 120" /><b>$ / mois</b></span></label>
          </div>
          {error && <p role="alert" className="sizingCustomerError">{error}</p>}
        </section>
        <footer><Button secondary type="button" onClick={() => navigate(sizingSitePath(flow))}><ArrowLeft size={17} />Retour au site d’installation</Button><Button type="submit">Voir la recommandation <ArrowRight size={18} /></Button></footer>
      </form>
    </DetailLayout>
  </Page>
}
