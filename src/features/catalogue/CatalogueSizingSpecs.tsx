import { useState } from 'react'
import { FileCheck2, Save } from 'lucide-react'
import type { CatalogueProduct, CatalogueSizingSpecs as Specs } from '../../domain/catalogue'
import { Button, Input, ProductDetailPanel, Select } from '../../shared/ui'
import { saveCatalogueSizingSpecs } from './catalogue-records'

export function CatalogueSizingSpecs({ product }: { product: CatalogueProduct }) {
  const [specs, setSpecs] = useState<Specs>(product.sizingSpecs ?? { source: '' })
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const change = <K extends keyof Specs>(field: K, value: Specs[K]) => {
    setSpecs(previous => ({ ...previous, [field]: value }))
    setError(''); setSaved(false)
  }
  const number = (key: 'lengthMm' | 'widthMm' | 'continuousKw' | 'gridPeakKva' | 'backupPeakKva', label: string) =>
    <label>{label}<Input type="number" min=".01" step="any" value={specs[key] ?? ''} onChange={event => change(key, event.target.value === '' ? undefined : event.target.valueAsNumber)} /></label>
  if (product.category !== 'Panneaux solaires' && product.category !== 'Onduleurs') return null
  return <ProductDetailPanel title="Fiche de dimensionnement" icon={FileCheck2}>
    <form onSubmit={event => {
      event.preventDefault()
      try { saveCatalogueSizingSpecs(product.name, specs); setSaved(true); setError('') }
      catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.') }
    }}>
      <div className="configurationFields">
        <label>Référence ou source de la fiche<Input required value={specs.source} onChange={event => change('source', event.target.value)} /></label>
        {product.category === 'Panneaux solaires' ? <>
          {number('lengthMm', 'Longueur du module (mm)')}
          {number('widthMm', 'Largeur du module (mm)')}
        </> : <>
          {number('continuousKw', 'Puissance active continue (kW)')}
          {number('gridPeakKva', 'Puissance apparente maximale sur réseau (kVA)')}
          {number('backupPeakKva', 'Puissance apparente de pointe en secours (kVA)')}
          <label>Phase de l’onduleur<Select value={specs.phase ?? ''} onChange={event => change('phase', (event.target.value || undefined) as Specs['phase'])}>
            <option value="">À vérifier</option><option value="single">Monophasé</option><option value="three">Triphasé</option>
          </Select></label>
        </>}
      </div>
      <p className="detailCardNote">Indiquez les unités publiées par le fabricant. Djúa réutilise ces données dans les revues techniques.</p>
      <Button secondary type="submit"><Save size={16} />Enregistrer la fiche</Button>
      {saved && <p role="status">Fiche enregistrée.</p>}{error && <p role="alert">{error}</p>}
    </form>
  </ProductDetailPanel>
}
