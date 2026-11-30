import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileSpreadsheet, Table2, Upload } from 'lucide-react'
import { parseCatalogueCsv } from '../../domain/catalogue-import'
import type { CatalogueProduct } from '../../domain/catalogue'
import { workspaceStorage } from '../access/workspace'
import { Button, CreationActions, CreationPage, CreationSection, CreationSummary, DataTable, Input } from '../../shared/ui'
import { catalogueProducts, getCatalogueProducts } from './catalogue-records'

export function CatalogueImport() {
  const navigate = useNavigate()
  const [products, setProducts] = useState<CatalogueProduct[]>([])
  const [error, setError] = useState('')
  const fileVersion = useRef(0)
  const back = () => navigate('/produits', { replace: true })

  async function preview(file: File | undefined) {
    const version = ++fileVersion.current
    setProducts([])
    setError('')
    if (!file) return
    try {
      if (file.size > 1024 * 1024) throw new Error('CSV de 1 Mo maximum.')
      const parsed = parseCatalogueCsv(await file.text())
      if (version !== fileVersion.current) return
      setProducts(parsed.map(product => ({ ...product, active: true, used: false,
        image: catalogueProducts.find(item => item.category === product.category)?.image || '',
      })))
    } catch (cause) {
      if (version === fileVersion.current) setError(cause instanceof Error ? cause.message : 'CSV invalide.')
    }
  }

  function commit() {
    try {
      const names = new Set(getCatalogueProducts().map(product => product.name.toLocaleLowerCase('fr')))
      if (products.some(product => names.has(product.name.toLocaleLowerCase('fr')))) throw new Error('Un nom existe déjà dans le catalogue. Renommez-le dans le CSV.')
      workspaceStorage.set('djua-catalogue-products', [...workspaceStorage.get<CatalogueProduct[]>('djua-catalogue-products', []), ...products])
      navigate('/produits', { replace: true, state: { importedProducts: products.length } })
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Import impossible.') }
  }

  return <CreationPage title="Importer un catalogue CSV" description="Vérifiez les produits et les prix en USD avant de les ajouter." backLabel="Retour au catalogue" onBack={back}
    summary={<CreationSummary title="Résumé de l’import" icon={FileSpreadsheet} items={[
      { label: 'Produits prêts', value: products.length }, { label: 'Utilisation dans les recommandations', value: 'À activer après import' },
    ]} />}>
    <form className="creationForm" onSubmit={event => { event.preventDefault(); if (products.length) commit() }}>
      <CreationSection title="Fichier à importer" icon={FileSpreadsheet}>
        <label>Fichier CSV <Input type="file" accept=".csv,text/csv" onChange={event => void preview(event.target.files?.[0])} /></label>
        <p>Colonnes attendues : nom, marque, categorie, puissance, detail, prix.</p>
        <p>Catégories : Panneaux solaires, Batteries, Onduleurs, Accessoires.</p>
      </CreationSection>
      {products.length > 0 && <CreationSection title="Aperçu des produits" icon={Table2}>
        <div className="creationTable"><DataTable><thead><tr><th>Nom</th><th>Catégorie</th><th>Prix (USD)</th></tr></thead>
          <tbody>{products.slice(0, 15).map(product => <tr key={product.name}><td>{product.name}</td><td>{product.category}</td><td>{product.price}</td></tr>)}</tbody>
        </DataTable></div>
        {products.length > 15 && <p>Les 15 premiers produits sont affichés.</p>}
      </CreationSection>}
      {error && <p className="accessError" role="alert">{error}</p>}
      <CreationActions onCancel={back}><Button type="submit" disabled={!products.length}><Upload size={16} />Ajouter les produits</Button></CreationActions>
    </form>
  </CreationPage>
}
