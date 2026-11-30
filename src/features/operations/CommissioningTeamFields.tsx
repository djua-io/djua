import { demoTechnicianIdentity } from '../../domain/workspace-access'
import { isDemoWorkspace } from '../access/workspace'
import { Input } from '../../shared/ui'
import { readFieldTeam, technicianName } from './field-team'

export function commissioningTeamName(ids: string[]) {
  return ids.length ? ids.map(technicianName).join(', ') : 'Non affecté'
}

export function CommissioningTeamFields({ shopId, selected, onChange, disabled = false }: {
  shopId?: string; selected: string[]; onChange: (ids: string[]) => void; disabled?: boolean
}) {
  const team = readFieldTeam(shopId).filter(person => person.skills.includes('installation'))
  const ids = isDemoWorkspace() ? selected.map(demoTechnicianIdentity) : selected
  const options = [...team.map(person => ({ ...person, existingOnly: false })), ...ids.filter(id => !team.some(person => person.id === id))
    .map(id => ({ id, name: technicianName(id), available: false, existingOnly: true }))]
  return <fieldset className="commissionTeamFields" disabled={disabled}>
    <legend>Installateurs</legend>
    {options.length ? options.map(person => {
      const checked = ids.includes(person.id)
      return <label key={person.id} className="commissionTeamOption">
        <Input type="checkbox" checked={checked} disabled={person.existingOnly && !checked}
          onChange={() => onChange(checked ? ids.filter(id => id !== person.id) : [...ids, person.id])} />
        <span>{person.name}{!person.available && <small>Disponibilité à confirmer</small>}</span>
      </label>
    }) : <p className="opsHint">Aucun installateur disponible pour ce shop.</p>}
  </fieldset>
}
