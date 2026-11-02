import './filter-tabs.css'

export type FilterTab<T extends string = string> = { value: T; label: string; count?: number }

/** Filters one list; these are toggle buttons, rather than navigation between tab panels. */
export function FilterTabs<T extends string>({ label, options, value, onChange }: { label: string; options: FilterTab<T>[]; value: T; onChange: (value: T) => void }) {
  return <nav className="filterTabs" aria-label={label}>
    {options.map(option => <button type="button" key={option.value} aria-pressed={value === option.value} className={value === option.value ? 'is-active' : ''} onClick={() => onChange(option.value)}>
      {option.label}{option.count !== undefined && <span className="filterTabCount">{option.count.toLocaleString('fr-FR')}</span>}
    </button>)}
  </nav>
}
