import { useId } from 'react'
import { Check } from 'lucide-react'
import './sizing-illustrated-choices.css'

export type IllustratedOption<Value extends string> = { value: Value; label: string; image: string; detail?: string }

export function IllustratedChoices<Value extends string>({ label, value, options, onChange, compact = false }: {
  label: string
  value: Value | ''
  options: IllustratedOption<Value>[]
  onChange: (value: Value) => void
  compact?: boolean
}) {
  const name = useId()
  return <fieldset className={compact ? 'sizingSiteChoices sizingSiteChoices--compact' : 'sizingSiteChoices'}>
    <legend>{label}</legend>
    <div className={`sizingSiteOptions sizingSiteOptions--${options.length}`}>
      {options.map((option, index) => {
        const detail = option.detail ? `${name}-detail-${index}` : undefined
        return <label className="sizingSiteOption" key={option.value}>
          <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} aria-label={option.label} aria-describedby={detail} />
          <span className="sizingSiteOptionCheck" aria-hidden="true"><Check size={13} /></span>
          <img src={option.image} alt="" />
          <span>{option.label}</span>
          {detail && <small id={detail}>{option.detail}</small>}
        </label>
      })}
    </div>
  </fieldset>
}
