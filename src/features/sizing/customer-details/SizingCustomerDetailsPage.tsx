import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, UserRound } from 'lucide-react'
import { Button, DetailLayout, Page } from '../../../shared/ui'
import { sizingDraftStorage } from '../../../features/access/workspace'
import { sizingCustomerError, type SizingCustomerContext } from '../../../domain/sizing-customer'
import { formatSizingSiteAddress, hasSizingSiteAddress, type SizingSiteAddress } from '../../../domain/sizing-site-address'
import { SizingCustomerRecap } from './SizingCustomerRecap'
import { readSizingFlow, sizingElectricityPath, sizingNeedsPath, sizingSitePath, type SizingFlow } from '../sizing-flow'
import { readSizingSite } from '../installation-site/sizing-site-draft'
import { readSizingElectricity } from '../electricity/sizing-electricity-draft'
import './customer-details.css'

export const SIZING_CUSTOMER_CONTEXT_KEY = 'djua-sizing-customer-context-v1'

/** Minimal customer information collected before preparing a recommendation. */
export function SizingCustomerDetailsPage() {
  const flow = readSizingFlow(useLocation().search)
  const { address } = readSizingSite(flow)
  if (!hasSizingSiteAddress(address)) return <Navigate replace to={sizingSitePath(flow)} />
  if (!readSizingElectricity(flow).connected) return <Navigate replace to={sizingElectricityPath(flow)} />
  return <CustomerDetailsForm key={flow} flow={flow} siteAddress={address} />
}

function CustomerDetailsForm({ flow, siteAddress }: { flow: SizingFlow; siteAddress: SizingSiteAddress }) {
  const navigate = useNavigate()
  const buildingFlow = flow === 'building'
  const address = formatSizingSiteAddress(siteAddress)
  const previous = sizingDraftStorage.get<SizingCustomerContext | null>(SIZING_CUSTOMER_CONTEXT_KEY, null)
  const legacyAddressMatches = !previous?.siteAddress && siteAddress.city === 'Kinshasa' && previous?.commune === siteAddress.commune && previous.neighborhood === siteAddress.neighborhood.trim()
  const saved = previous?.address === address || legacyAddressMatches ? previous : null
  const [firstName, setFirstName] = useState(saved?.firstName ?? '')
  const [lastName, setLastName] = useState(saved?.lastName ?? '')
  const [postName, setPostName] = useState(saved?.postName ?? '')
  const [phone, setPhone] = useState(saved?.phone ?? '')
  const [email, setEmail] = useState(saved?.email ?? '')
  const [budget, setBudget] = useState(saved?.budget?.frequency === 'monthly' ? String(saved.budget.amount) : '')
  const [error, setError] = useState('')
  const continueToRecommendation = () => {
    const customer: SizingCustomerContext = {
      firstName: firstName.trim(), lastName: lastName.trim(), postName: postName.trim(),
      phone: phone.trim(), email: email.trim(), commune: siteAddress.commune, neighborhood: siteAddress.neighborhood.trim(),
      siteAddress, address, locationLabel: [siteAddress.neighborhood.trim(), siteAddress.commune, siteAddress.city].join(', '),
      ...(Number(budget) > 0 ? { budget: { amount: Number(budget), frequency: 'monthly' as const } } : {}),
    }
    const issue = sizingCustomerError(customer)
    if (issue) { setError(issue); return }
    sizingDraftStorage.set(SIZING_CUSTOMER_CONTEXT_KEY, customer)
    navigate('/dimensionnements/nouveau/recommandation' + (buildingFlow ? '?flow=building' : ''))
  }

  return <Page className="sizingCustomerDetailsPage" title="Coordonnées du client" sub="Renseignez l’identité, le contact et le budget mensuel du client pour préparer sa recommandation.">
    <DetailLayout sidebarLabel="Récapitulatif des besoins et météo" sidebar={<SizingCustomerRecap commune={siteAddress.commune} neighborhood={siteAddress.neighborhood} city={siteAddress.city} backRoute={sizingNeedsPath(flow)} buildingFlow={buildingFlow} />}>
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
            <label className="sizingCustomerBudgetField">Budget maximum mensuel <small>(facultatif)</small><span className="sizingCustomerBudgetControl"><input value={budget} onChange={event => setBudget(event.target.value)} inputMode="decimal" type="number" min="0" step="0.01" placeholder="Ex. : 120" /><b>$ / mois</b></span></label>
          </div>
          {error && <p role="alert" className="sizingCustomerError">{error}</p>}
        </section>
        <div className="sizingCustomerSiteAddress"><span><b>Adresse d’installation</b>{address}</span><Link to={sizingSitePath(flow)}>Modifier l’adresse</Link></div>
        <footer><Button secondary type="button" onClick={() => navigate(sizingElectricityPath(flow))}><ArrowLeft size={17} />Retour au réseau électrique</Button><Button type="submit">Voir la recommandation <ArrowRight size={18} /></Button></footer>
      </form>
    </DetailLayout>
  </Page>
}
