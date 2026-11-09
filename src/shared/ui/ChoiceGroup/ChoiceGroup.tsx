import { useId } from 'react'
import './choice-group.css'

/** Visible single-choice cards, using native radio keyboard behaviour. */
export function ChoiceGroup({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void }) {
  const name = useId()
  return <fieldset className="choiceGroup"><legend>{label}</legend>{options.map(option => <label key={option.value} className={'choiceOption' + (value === option.value ? ' is-selected' : '')}><input type="radio" name={name} checked={value === option.value} value={option.value} onChange={() => onChange(option.value)} /><span>{option.label}</span></label>)}</fieldset>
}
