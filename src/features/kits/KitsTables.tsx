import { ArrowRight, ClipboardList, PackageOpen, ReceiptText, ShoppingCart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { kitInstallments, kitSaleBalance, kitSalePaid, kitSaleReference, kitSaleStatus, kitSaleTotal, type Kit, type KitMovement, type KitSale } from '../../domain/kits'
import { activatableRow, Button, DataTable, DetailCard, Drawer, PhoneLink, TableEmptyState } from '../../shared/ui'
import { kitDate, kitMoney, movementLabels } from './kit-format'
import { KitVisual } from './KitVisual'
import { KitInstallmentRows } from './KitPaymentTerms'

type ShopName = (id: string) => string
type KitStockRow = { kit: Kit; shopId: string; quantity: number; activeShop: boolean }

export function stockLabel(quantity: number, threshold: number) {
  return quantity === 0 ? 'Rupture' : quantity <= threshold ? 'Stock bas' : 'En stock'
}

export function KitOffersTable({ kits, available, detailPath, open, sell }: {
  kits: Kit[]; available: (kitId: string) => number; detailPath: (id: string) => string
  open: (id: string) => void; sell: (id: string) => void
}) {
  return <div className="kitOffersTable kitTableScroll"><DataTable className="kitTable" aria-label="Offres de kits">
    <thead><tr><th scope="col">Kit</th><th scope="col">Composition</th><th scope="col">Prix (USD)</th><th scope="col">Disponible</th><th scope="col">Statut</th><th scope="col">Actions</th></tr></thead>
    <tbody>{kits.map(kit => {
      const quantity = available(kit.id)
      const units = kit.contents.reduce((total, part) => total + part.quantity, 0)
      return <tr key={kit.id} aria-label={'Ouvrir ' + kit.name} {...activatableRow(() => open(kit.id))}>
        <td><Link className="kitTableProduct" to={detailPath(kit.id)}><KitVisual kitId={kit.id} thumbnail /><span><b>{kit.name}</b><small>{kit.sku}</small></span></Link></td>
        <td>{kit.contents.length} {kit.contents.length === 1 ? 'élément' : 'éléments'}<small>{units} {units === 1 ? 'unité' : 'unités'} par kit</small></td>
        <td><b>{kitMoney(kit.unitPrice)}</b></td>
        <td>{quantity}</td>
        <td><span className={'kitStatus ' + (kit.active ? quantity > 0 ? 'kitStatus--positive' : 'kitStatus--warning' : '')}>
          {kit.active ? stockLabel(quantity, 0) : 'Inactif'}
        </span></td>
        <td><Button secondary disabled={!kit.active || quantity === 0} aria-label={'Vendre ' + kit.name} onClick={() => sell(kit.id)}>
          <ShoppingCart size={15} aria-hidden="true" />Vendre
        </Button></td>
      </tr>
    })}</tbody>
  </DataTable></div>
}

export function KitInventory({ rows, movements, shopName, change }: {
  rows: KitStockRow[]; movements: KitMovement[]; shopName: ShopName; change: (row: KitStockRow) => void
}) {
  const kits = new Map(rows.map(row => [row.kit.id, row.kit.name]))
  return <>
    <DetailCard title="Inventaire par shop">
      {rows.length ? <div className="kitTableScroll"><DataTable className="kitTable" aria-label="Inventaire des kits">
        <thead><tr><th scope="col">Kit</th><th scope="col">Shop</th><th scope="col">Disponible</th><th scope="col">Seuil</th><th scope="col">État</th><th scope="col">Action</th></tr></thead>
        <tbody>{rows.map(row => {
          const { kit, shopId, quantity, activeShop } = row
          return <tr key={shopId + ':' + kit.id} {...(activeShop ? activatableRow(() => change(row)) : {})}>
            <td><b>{kit.name}</b><small>{kit.sku}</small></td><td>{shopName(shopId)}</td><td>{quantity}</td><td>{kit.lowStock}</td>
            <td><span className={'kitStatus ' + (quantity <= kit.lowStock ? 'kitStatus--warning' : 'kitStatus--positive')}>{stockLabel(quantity, kit.lowStock)}</span></td>
            <td>{activeShop ? <Button secondary onClick={() => change(row)}>Gérer le stock</Button> : <span>Shop inactif</span>}</td>
          </tr>
        })}</tbody>
      </DataTable></div> : <TableEmptyState icon={PackageOpen} title="Aucun stock à afficher" description="L’inventaire indique le stock de chaque kit par shop." />}
    </DetailCard>
    <DetailCard title="Historique des mouvements">
      {movements.length ? <div className="kitTableScroll"><DataTable className="kitTable" aria-label="Mouvements de stock">
        <thead><tr><th scope="col">Date et agent</th><th scope="col">Mouvement</th><th scope="col">Kit</th><th scope="col">Shop</th><th scope="col">Quantité</th><th scope="col">Note</th></tr></thead>
        <tbody>{[...movements].reverse().map(movement => <tr key={movement.id}>
          <td>{kitDate(movement.at)}<small>{movement.actor}</small></td><td>{movementLabels[movement.kind]}</td>
          <td>{kits.get(movement.kitId) ?? 'Kit'}</td><td>{shopName(movement.shopId)}{movement.otherShopId && <small>{shopName(movement.otherShopId)}</small>}</td>
          <td><strong>{movement.quantity > 0 ? '+' : ''}{movement.quantity}</strong></td><td>{movement.note || '—'}</td>
        </tr>)}</tbody>
      </DataTable></div> : <TableEmptyState icon={ClipboardList} title="Aucun mouvement de stock" description="Les entrées et sorties de stock du périmètre s’afficheront ici." />}
    </DetailCard>
  </>
}

export function KitSales({ sales, shopName, open }: { sales: KitSale[]; shopName: ShopName; open: (id: string) => void }) {
  return <DetailCard title="Historique des ventes">
    {sales.length ? <div className="kitTableScroll"><DataTable className="kitTable" aria-label="Ventes de kits">
      <thead><tr><th scope="col">Vente et client</th><th scope="col">Kit</th><th scope="col">Shop</th><th scope="col">Total</th><th scope="col">Solde</th><th scope="col">Statut</th><th scope="col">Action</th></tr></thead>
      <tbody>{[...sales].reverse().map(sale => <tr key={sale.id} {...activatableRow(() => open(sale.id))}>
        <td><b>{kitSaleReference(sale.id)}</b><small>{sale.customer}</small>{sale.phone && <PhoneLink phone={sale.phone} />}</td>
        <td>{sale.kitName}<small>Quantité {sale.quantity}</small></td><td>{shopName(sale.shopId)}<small>{kitDate(sale.at)}</small></td>
        <td>{kitMoney(kitSaleTotal(sale))}</td><td>{sale.cancellation ? '—' : kitMoney(kitSaleBalance(sale))}</td>
        <td><span className={'kitStatus ' + (sale.cancellation ? '' : kitSaleBalance(sale) ? 'kitStatus--warning' : 'kitStatus--positive')}>{kitSaleStatus(sale)}</span></td>
        <td><Button secondary aria-label={'Voir ' + kitSaleReference(sale.id)} onClick={() => open(sale.id)}>Voir<ArrowRight size={15} /></Button></td>
      </tr>)}</tbody>
    </DataTable></div> : <TableEmptyState icon={ReceiptText} title="Aucune vente de kit" description="Enregistrez une vente ou modifiez les filtres pour afficher d’autres résultats." />}
  </DetailCard>
}

export function KitSaleDetails({ sale, shopName, close, pay, cancel }: {
  sale: KitSale; shopName: ShopName; close: () => void; pay: () => void; cancel?: () => void
}) {
  const schedule = sale.paymentPlan ? kitInstallments(sale.unitPrice, sale.paymentPlan, sale.quantity) : undefined
  return <Drawer title={kitSaleReference(sale.id)} subtitle={kitSaleStatus(sale)} onClose={close}>
    <div className="kitReceipt">
      <h3>Vente</h3>
      <dl>
        <dt>Kit</dt><dd>{sale.kitName}</dd><dt>Quantité</dt><dd>{sale.quantity}</dd>
        <dt>Shop</dt><dd>{shopName(sale.shopId)}</dd><dt>Client</dt><dd>{sale.customer}{sale.phone && <> · <PhoneLink phone={sale.phone} /></>}</dd>
        <dt>Vendeur</dt><dd>{sale.actor}</dd><dt>Date</dt><dd>{kitDate(sale.at)}</dd>
      </dl>
      {schedule && <><h3>Échéancier convenu</h3><dl><KitInstallmentRows schedule={schedule} /></dl></>}
      <h3>Paiements enregistrés</h3>
      {sale.payments.length ? <ul className="kitPayments">{sale.payments.map(payment => <li key={payment.id}>
        <span><b>{payment.method}</b><small>{[kitDate(payment.at), payment.actor, payment.reference].filter(Boolean).join(' · ')}</small></span>
        <strong>{kitMoney(payment.amount)}</strong>
      </li>)}</ul> : <p>Aucun paiement enregistré.</p>}
      <dl className="kitReceiptTotals">
        <dt>Montant total</dt><dd>{kitMoney(kitSaleTotal(sale))}</dd><dt>Montant enregistré</dt><dd>{kitMoney(kitSalePaid(sale))}</dd>
        {!sale.cancellation && <><dt>Solde à régler</dt><dd><b>{kitMoney(kitSaleBalance(sale))}</b></dd></>}
      </dl>
      {sale.cancellation && <p className="kitFormNote">Annulée le {kitDate(sale.cancellation.at)} par {sale.cancellation.actor}<br />{sale.cancellation.reason}</p>}
      {!sale.cancellation && <footer className="kitFormActions">
        {cancel && <Button secondary onClick={cancel}>Annuler la vente</Button>}
        {kitSaleBalance(sale) > 0 && <Button onClick={pay}>Enregistrer un versement</Button>}
      </footer>}
    </div>
  </Drawer>
}
