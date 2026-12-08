import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, PlugZap } from 'lucide-react'
import { electricityConnections, electricityOutages, electricityProviders, type SizingElectricity } from '../../../domain/sizing-electricity'
import { hasSizingSiteAddress } from '../../../domain/sizing-site-address'
import { Button, ChoiceGroup, DetailCard, DetailLayout, Page } from '../../../shared/ui'
import { SizingMeasurement } from '../SizingMeasurement'
import { SizingSiteSummary } from '../installation-site/SizingSiteSummary'
import { readSizingSite } from '../installation-site/sizing-site-draft'
import { readSizingFlow, sizingCustomerPath, sizingSitePath, type SizingFlow } from '../sizing-flow'
import { emptySizingElectricity, readSizingElectricity, saveSizingElectricity } from './sizing-electricity-draft'
import './sizing-electricity.css'

const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))
const connectionOptions = [{ value: 'yes', label: 'Oui' }, { value: 'no', label: 'Non' }]
const providerOptions = options(electricityProviders)
const phaseOptions = options(electricityConnections)
const outageOptions = options(electricityOutages)
const saveError = 'Impossible d’enregistrer les informations du réseau dans ce navigateur.'

export function SizingElectricityPage() {
  const flow = readSizingFlow(useLocation().search)
  const site = readSizingSite(flow)
  if (!hasSizingSiteAddress(site.address)) return <Navigate to={sizingSitePath(flow)} replace />
  return <ElectricityForm key={flow} flow={flow} site={site} />
}

function ElectricityForm({ flow, site }: { flow: SizingFlow; site: ReturnType<typeof readSizingSite> }) {
  const navigate = useNavigate()
  const [electricity, setElectricity] = useState(() => readSizingElectricity(flow))
  const [error, setError] = useState('')

  const setField = <Field extends keyof SizingElectricity>(name: Field, value: SizingElectricity[Field]) => {
    setElectricity(current => ({ ...current, [name]: value }))
  }

  useEffect(() => {
    try { saveSizingElectricity(flow, electricity); setError('') }
    catch { setError(saveError) }
  }, [electricity, flow])

  const continueToCustomer = () => {
    if (!electricity.connected) return
    try { saveSizingElectricity(flow, electricity); navigate(sizingCustomerPath(flow)) }
    catch { setError(saveError) }
  }

  return <Page className="sizingInstallationSitePage" title="Réseau électrique" sub="Renseignez l’alimentation actuelle du site, la disponibilité du courant et son coût.">
    <DetailLayout sidebarLabel="Récapitulatif du site" sidebar={<SizingSiteSummary site={site} />}>
      <form className="sizingSiteForm sizingElectricityForm" onSubmit={event => { event.preventDefault(); continueToCustomer() }}>
        <DetailCard title="Accès au réseau" meta={<PlugZap size={20} />}>
          <ChoiceGroup label="Le site est-il raccordé au réseau (SNEL, Virunga, Socode…) ?" value={electricity.connected} options={connectionOptions} onChange={value => {
            if (value === 'yes') setField('connected', 'yes')
            else setElectricity({ ...emptySizingElectricity, connected: 'no' })
          }} />
        </DetailCard>
        {electricity.connected === 'yes' && <DetailCard title="Raccordement, disponibilité et coût">
          <div className="sizingElectricityGrid">
            <div className="sizingElectricityProvider">
              <ChoiceGroup label="Fournisseur" value={electricity.provider} options={providerOptions} onChange={value => setField('provider', value as SizingElectricity['provider'])} />
              {electricity.provider === 'other' && <label className="sizingElectricityOther">Nom du fournisseur<input value={electricity.otherProvider} onChange={event => setField('otherProvider', event.target.value)} /></label>}
            </div>
            <ChoiceGroup label="Raccordement" value={electricity.connection} options={phaseOptions} onChange={value => setField('connection', value as SizingElectricity['connection'])} />
            <SizingMeasurement label="Heures de courant par jour (en moyenne)" unit="h / jour" max={24} value={electricity.dailyHours} onChange={value => setField('dailyHours', value)} />
            <SizingMeasurement label="Facture réseau mensuelle" unit="$ / mois" value={electricity.monthlyBill} onChange={value => setField('monthlyBill', value)} />
            <SizingMeasurement label="Consommation mensuelle (si connue)" unit="kWh / mois" value={electricity.monthlyUse} onChange={value => setField('monthlyUse', value)} hint="Indiquée sur la facture ou le compteur prépayé." />
            <ChoiceGroup label="Fréquence des coupures" value={electricity.outages} options={outageOptions} onChange={value => setField('outages', value as SizingElectricity['outages'])} />
          </div>
        </DetailCard>}
        {error && <p className="sizingSiteError" role="alert">{error}</p>}
        <footer className="sizingSiteActions">
          <Button secondary onClick={() => navigate(sizingSitePath(flow))}><ArrowLeft size={17} />Retour au site d’installation</Button>
          <Button type="submit" disabled={!electricity.connected}>Continuer vers les coordonnées <ArrowRight size={18} /></Button>
        </footer>
      </form>
    </DetailLayout>
  </Page>
}
