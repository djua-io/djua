import { Boxes, CreditCard, FileText, Layers, Package, Pencil, ShoppingCart, Tag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { kitOfferSchedule, type Kit } from '../../domain/kits'
import { Button, DataTable, ProductDetailLayout, ProductDetailPanel } from '../../shared/ui'
import { getCatalogueProducts } from '../catalogue'
import { KitVisual } from './KitVisual'
import { KitInstallmentRows } from './KitPaymentTerms'
import { kitMoney } from './kit-format'

export type KitDetailsTab = 'overview' | 'payments' | 'stock'

function KitComposition({ kit, canOpenCatalogue }: { kit: Kit; canOpenCatalogue: boolean }) {
  const catalogue = new Map(canOpenCatalogue ? getCatalogueProducts().map(product => [product.name, product]) : [])
  return <ProductDetailPanel title="Composition du kit" icon={Layers}>
    <div className="kitTableScroll"><DataTable className="kitTable kitComponentTable" aria-label="Composition du kit">
      <thead><tr><th scope="col">Élément</th><th scope="col">Quantité par kit</th></tr></thead>
      <tbody>{kit.contents.map((part, index) => {
        const product = part.catalogueProductName ? catalogue.get(part.catalogueProductName) : undefined
        return <tr key={index}>
          <td>{product ? <>
            <Link to={'/produits/' + encodeURIComponent(product.name)}>{part.name}</Link>
            <small>{product.brand}</small>
          </> : <b>{part.name}</b>}</td>
          <td>{part.quantity}</td>
        </tr>
      })}</tbody>
    </DataTable></div>
  </ProductDetailPanel>
}

export function KitDetails({ kit, quantity, scopeLabel, tab, setTab, stock, canEdit, canManageStock, edit, sell, shopName }: {
  kit: Kit; quantity: number; scopeLabel: string; tab: KitDetailsTab; setTab: (tab: KitDetailsTab) => void
  stock: { shopId: string; quantity: number }[]; canEdit: boolean; canManageStock: boolean
  edit: () => void; sell: () => void; shopName: (shopId: string) => string
}) {
  const price = kitMoney(kit.unitPrice)
  const schedule = kitOfferSchedule(kit)
  const units = kit.contents.reduce((total, part) => total + part.quantity, 0)
  const status = <span className={'catalogueStatus ' + (kit.active ? 'active' : 'inactive')}><i />{kit.active ? 'Actif' : 'Inactif'}</span>
  return <ProductDetailLayout<KitDetailsTab>
    title={kit.name} metadata={<><span>{kit.sku}</span>{status}</>}
    actions={<>
      {canEdit && <Button secondary onClick={edit}><Pencil size={16} aria-hidden="true" />Modifier le kit</Button>}
      <Button onClick={sell} disabled={!kit.active || !schedule || quantity === 0}><ShoppingCart size={16} aria-hidden="true" />Souscrire au kit</Button>
    </>}
    visual={<KitVisual kitId={kit.id} />} metricsLabel="Indicateurs du kit" metrics={[
      { icon: Layers, label: 'Éléments distincts', value: kit.contents.length },
      { icon: Package, label: 'Unités par kit', value: units },
      { icon: Boxes, label: 'Kits disponibles', value: quantity },
      { icon: Tag, label: 'Souscription initiale', value: schedule ? kitMoney(schedule.firstPayment) : '—' },
    ]}
    tabsLabel="Rubriques de la fiche du kit" currentTab={tab} onTabChange={setTab} tabs={[
      { value: 'overview', label: 'Vue d’ensemble' }, { value: 'payments', label: 'Modalités de paiement' }, { value: 'stock', label: 'Stock par shop' },
    ]}
    sidebarLabel="Résumé et stock du kit" sidebar={tab !== 'stock' && <ProductDetailPanel title="Résumé du kit" icon={Package} summary>
      <dl>
        <dt>Catégorie</dt><dd>Kit solaire</dd>
        <dt>Référence</dt><dd>{kit.sku}</dd>
        <dt>Montant total</dt><dd>{price}</dd>
        {schedule && <><dt>Réabonnement</dt><dd>{kitMoney(schedule.monthly)} / mois</dd></>}
        <dt>Statut</dt><dd>{status}</dd>
        {canManageStock && <><dt>Seuil par shop</dt><dd>{kit.lowStock}</dd></>}
        <dt>Périmètre du stock</dt><dd>{scopeLabel}</dd>
      </dl>
    </ProductDetailPanel>}>
    {tab === 'overview' && <ProductDetailPanel title="Informations générales" icon={FileText}>
      <div className="productDetailData">
        <span><small>Nom du kit</small><b>{kit.name}</b></span><span><small>Référence</small><b>{kit.sku}</b></span>
        <span><small>Catégorie</small><b>Kit solaire</b></span><span><small>Montant total</small><b>{price}</b></span>
      </div>
    </ProductDetailPanel>}
    {tab === 'overview' && <KitComposition kit={kit} canOpenCatalogue={canEdit} />}
    {tab === 'payments' && <ProductDetailPanel title="Modalités de paiement" icon={CreditCard}>
      <dl className="kitTermsFacts">
        <dt>Prix total par kit</dt><dd>{price}</dd>
        {schedule
          ? <KitInstallmentRows schedule={schedule} />
          : <><dt>Échéancier</dt><dd>À configurer avant toute souscription</dd></>}
      </dl>
    </ProductDetailPanel>}
    {tab === 'stock' && <ProductDetailPanel title="Inventaire par shop" icon={Boxes}>
      {stock.length ? <DataTable className="kitTable kitStockTable" aria-label="Inventaire des kits">
        <thead><tr><th scope="col">Shop</th><th scope="col">Disponible</th></tr></thead>
        <tbody>{stock.map(({ shopId, quantity }) => <tr key={shopId}>
          <th scope="row">{shopName(shopId)}</th><td>{quantity}</td>
        </tr>)}</tbody>
      </DataTable> : <p role="status">Aucun shop dans ce périmètre.</p>}
    </ProductDetailPanel>}
  </ProductDetailLayout>
}
