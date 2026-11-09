import { commissioningAddressDetails, kinshasaCommunes, type CommissioningAddressDetails } from '../../domain/commissioning-address'
import type { CommissioningRecord } from '../../domain/commissioning'
import { Input, Select } from '../../shared/ui'

export function CommissioningAddressFields({ record, disabled = false, onChange, onReferenceChange }: { record: CommissioningRecord; disabled?: boolean; onChange: (field: keyof CommissioningAddressDetails, value: string) => void; onReferenceChange: (value: string) => void }) {
  const details = commissioningAddressDetails(record)
  return <fieldset className="commissionAddressFields" disabled={disabled}><legend>Adresse d’installation</legend>
    <div className="commissionAddressGrid">
      <label className="scheduleField">Commune<Select value={details.commune} onChange={event => onChange('commune', event.target.value)}><option value="" disabled>Sélectionner une commune</option>{details.commune && !kinshasaCommunes.some(commune => commune === details.commune) && <option>{details.commune}</option>}{kinshasaCommunes.map(commune => <option key={commune}>{commune}</option>)}</Select></label>
      <label className="scheduleField">Quartier<Input value={details.neighborhood} placeholder="Nom du quartier" onChange={event => onChange('neighborhood', event.target.value)} /></label>
      <label className="scheduleField">Rue/Avenue<Input value={details.street} placeholder="Nom de la rue ou de l’avenue" onChange={event => onChange('street', event.target.value)} /></label>
      <label className="scheduleField">Numéro<Input value={details.number} placeholder="Ex. : 12B" onChange={event => onChange('number', event.target.value)} /></label>
    </div>
    <label className="scheduleField">Adresse de référence / Repère<Input value={record.address} placeholder="Adresse existante ou point de repère" onChange={event => onReferenceChange(event.target.value)} /></label>
  </fieldset>
}
