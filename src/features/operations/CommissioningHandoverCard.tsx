import { ClipboardCheck } from 'lucide-react'
import { handoverChecks, handoverResultLabels, type CommissioningHandover, type HandoverCheck, type HandoverResult } from '../../domain/commissioning'
import { DetailCard, Select } from '../../shared/ui'

export function CommissioningHandoverCard({ handover, readOnly, required, onChange }: {
  handover?: CommissioningHandover
  readOnly: boolean
  required: boolean
  onChange: (next: CommissioningHandover) => void
}) {
  const update = (key: HandoverCheck, result: HandoverResult) => onChange({ ...handover, [key]: result })
  return <DetailCard title="Contrôles et essais de réception" meta={<ClipboardCheck size={20} />}>
    {required && !readOnly && <p className="detailCardNote">Renseignez les résultats et les relevés avant de terminer ce dossier. Justifiez les contrôles non applicables.</p>}
    {readOnly && !handover && <p className="detailCardNote">Aucun relevé de réception enregistré.</p>}
    {(!readOnly || handover) && (Object.keys(handoverChecks) as HandoverCheck[]).map(key => {
      const result: HandoverResult = handover?.[key] ?? { outcome: '', details: '' }
      return <fieldset className="commissionHandoverCheck" key={key}>
        <legend>{handoverChecks[key]}</legend>
        {readOnly ? <>
          <strong>{handoverResultLabels[result.outcome]}</strong>
          {result.details && <p>{result.details}</p>}
          {result.author && <small>{result.author}{result.at && ' · ' + new Date(result.at).toLocaleDateString('fr-FR')}</small>}
        </> : <div className="configurationFields">
          <label>Résultat<Select value={result.outcome} onChange={event => update(key, { ...result, outcome: event.target.value as HandoverResult['outcome'] })}>
            {Object.entries(handoverResultLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </Select></label>
          <label>Relevé, constat ou justification<textarea rows={2} value={result.details} onChange={event => update(key, { ...result, details: event.target.value })} /></label>
        </div>}
      </fieldset>
    })}
  </DetailCard>
}
