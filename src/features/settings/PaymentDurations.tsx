import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { WorkspaceSettings } from '../../domain/settings'
import { Button, Input, Select } from '../../shared/ui'

type QuoteSettings = WorkspaceSettings['quotes']
const commonDurations = [6, 12, 18, 24, 36, 48, 60]
const sortDurations = (a: number, b: number) => a - b

export function PaymentDurations({ quotes, onChange }: { quotes: QuoteSettings; onChange: (quotes: QuoteSettings) => void }) {
  const [custom, setCustom] = useState('')
  const selected = [...new Set(quotes.durations)].sort(sortDurations)
  const options = [...new Set([...commonDurations, ...selected])].sort(sortDurations)
  const customDuration = Number(custom)
  const canAdd = /^\d+$/.test(custom) && customDuration >= 1 && customDuration <= 120 && !selected.includes(customDuration)

  const setDurations = (durations: number[]) => {
    onChange({
      ...quotes,
      durations,
      defaultDuration: durations.includes(quotes.defaultDuration) ? quotes.defaultDuration : durations[0],
    })
  }

  const addDuration = () => {
    if (!canAdd) return
    setDurations([...selected, customDuration].sort(sortDurations))
    setCustom('')
  }

  return <>
    <div className="configurationDurations">
      <span className="configurationDurationsTitle">Durées autorisées (mois)</span>
      <div className="choicePills" role="group" aria-label="Durées autorisées (mois)">
        {options.map(duration => {
          const active = selected.includes(duration)
          return <button type="button" key={duration} aria-label={`${duration} mois`} aria-pressed={active}
            disabled={active && selected.length === 1}
            onClick={() => setDurations(active ? selected.filter(value => value !== duration) : [...selected, duration].sort(sortDurations))}>
            {duration}
          </button>
        })}
      </div>
      <div className="configurationDurationEntry">
        <label>Autre durée (mois)
          <Input inputMode="numeric" value={custom} placeholder="1 à 120" onChange={event => setCustom(event.target.value)}
            onKeyDown={event => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              addDuration()
            }} />
        </label>
        <Button secondary disabled={!canAdd} onClick={addDuration}><Plus size={16} aria-hidden="true" />Ajouter</Button>
      </div>
    </div>
    <label>Durée mensuelle par défaut
      <Select value={quotes.defaultDuration} onChange={event => onChange({ ...quotes, defaultDuration: Number(event.target.value) })}>
        {selected.map(duration => <option value={duration} key={duration}>{duration} mois</option>)}
      </Select>
    </label>
  </>
}
