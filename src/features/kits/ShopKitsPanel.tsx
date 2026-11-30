import { Boxes, CircleCheck, CircleDollarSign, Package, ReceiptText, ShoppingCart } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import type { IdentityShop } from '../../domain/identity-access'
import { kitOfferSchedule, kitSaleBalance } from '../../domain/kits'
import { KpiCard, KpiGrid, TableEmptyState } from '../../shared/ui'
import { KitInventory, KitSales } from './KitsTables'
import { kitMoney } from './kit-format'
import { useKitsView } from './useKitsView'
import './kits.css'

export function ShopKitsPanel({ shop, actorId }: { shop: IdentityShop; actorId: string }) {
  const navigate = useNavigate()
  const { view, error } = useKitsView(actorId)
  if (error) return <p className="kitError" role="alert">{error}</p>
  if (!view) return <p role="status">Chargement des abonnements et du stock du shop…</p>

  const inventory = view.stock.filter(row => row.shopId === shop.id)
  const kits = new Map(view.kits.map(kit => [kit.id, kit]))
  const stockRows = inventory.flatMap(row => {
    const kit = kits.get(row.kitId)
    return kit ? [{ ...row, kit, activeShop: shop.active }] : []
  })
  const sales = view.sales.filter(sale => sale.shopId === shop.id)
  const activeCount = sales.filter(sale => kitSaleBalance(sale) > 0).length
  const settledCount = sales.filter(sale => !sale.cancellation && kitSaleBalance(sale) === 0).length
  const balance = sales.reduce((total, sale) => total + kitSaleBalance(sale), 0)
  const available = shop.active && stockRows.some(row => row.quantity > 0 && row.kit.active && kitOfferSchedule(row.kit))
  const kitsPath = (options: Record<string, string>) => '/kits?' + new URLSearchParams({ shop: shop.id, ...options }).toString()
  const shopName = () => shop.name

  return <div className="shopKitsPanel">
    <KpiGrid label="Indicateurs des kits du shop">
      <KpiCard icon={Boxes} label="Kits en stock" value={inventory.reduce((total, row) => total + row.quantity, 0)} description="Unités disponibles dans ce shop" tone="blue" />
      <KpiCard icon={ReceiptText} label="Abonnements en cours" value={activeCount} description="Abonnements avec un solde à régler" tone="orange" />
      <KpiCard icon={CircleCheck} label="Abonnements soldés" value={settledCount} description="Abonnements intégralement réglés" tone="green" />
      <KpiCard icon={CircleDollarSign} label="Solde à encaisser" value={kitMoney(balance)} description="Reste dû sur les abonnements du shop" tone="amber" />
    </KpiGrid>
    <div className="workspaceActions shopKitsActions">
      <Link className="button secondary" to={kitsPath({ tab: 'stock' })}><Boxes size={16} aria-hidden="true" />Voir l’inventaire</Link>
      {available && <Link className="button" to={kitsPath({ tab: 'sales', action: 'vente' })}><ShoppingCart size={16} aria-hidden="true" />Nouvel abonnement</Link>}
    </div>
    <KitSales sales={sales} shopName={shopName} singleShop open={subscription => navigate(kitsPath({ tab: 'sales', subscription }))} />
    {stockRows.length ? <KitInventory rows={stockRows} shopName={shopName} singleShop />
      : <TableEmptyState icon={Package} title="Aucun kit en inventaire" description="Le stock de ce shop apparaîtra ici." />}
  </div>
}
