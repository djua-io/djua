import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AlertCircle, BadgeCheck, Boxes, CircleDollarSign, Package, PackagePlus, Plus, ReceiptText, Search, ShoppingCart } from 'lucide-react'
import { Button, CreationPage, FilterTabs, Input, KpiCard, KpiGrid, Select, TableEmptyState } from '../../shared/ui'
import { useAccessSession } from '../access'
import { canManageKitStock, canOpenKits, kitOfferSchedule, kitSaleBalance, kitSaleReference, type Kit, type KitCommand } from '../../domain/kits'
import { visibleShops, type IdentityShop, type IdentityUser } from '../../domain/identity-access'
import { demoOrganizationId } from '../../domain/workspace-access'
import { KitCancellationForm, KitPaymentForm, KitSaleForm, KitStockForm } from './KitsForms'
import { KitOfferForm } from './KitOfferEditor'
import { KitInventory, KitOffersTable, KitSaleDetails, KitSales } from './KitsTables'
import { KitDetails, type KitDetailsTab } from './KitDetails'
import { saveKitCommand } from './kits-repository'
import { useKitsView } from './useKitsView'
import { kitMoney } from './kit-format'
import './kits.css'

type KitTab = 'offers' | 'stock' | 'sales'
type Panel =
  | { kind: 'offer'; kit: Kit }
  | { kind: 'cancel'; saleId: string }
type KitAction = 'stock' | 'vente' | 'versement'

const textKey = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr').trim()

function KitsWorkspace({ user, shops }: { user: IdentityUser; shops: IdentityShop[] }) {
  const navigate = useNavigate()
  const { kitId } = useParams()
  const { state } = useLocation()
  const { view, setView, error } = useKitsView(user.id)
  const [feedback, setFeedback] = useState(() => state?.kitCreated ? 'Kit enregistré.' : '')
  const [query, setQuery] = useState('')
  const [panel, setPanel] = useState<Panel>()
  const [params, setParams] = useSearchParams()
  const canEditOffers = user.role === 'admin'
  const canManageStock = canManageKitStock(user.role)
  const requestedTab = params.get('tab')
  const tab = requestedTab === 'sales' || requestedTab === 'stock' && canManageStock ? requestedTab : 'offers'
  const detailTab = requestedTab === 'stock' || requestedTab === 'payments' ? requestedTab : 'overview'
  const setTab = (value: KitTab | KitDetailsTab) => setParams(current => {
    const next = new URLSearchParams(current)
    next.delete('subscription')
    if (value === 'offers' || value === 'overview') next.delete('tab')
    else next.set('tab', value)
    return next
  })
  const shopName = (id: string) => shops.find(shop => shop.id === id)?.name ?? 'Autre shop'
  const activeShops = shops.filter(shop => shop.active)
  const selectedShop = shops.find(shop => shop.id === params.get('shop'))
  const shopSearch = selectedShop ? '?' + new URLSearchParams({ shop: selectedShop.id }).toString() : ''
  const createSearch = new URLSearchParams(shopSearch)
  if (tab !== 'offers') createSearch.set('tab', tab)
  const createPath = '/kits/nouveau' + (createSearch.toString() ? '?' + createSearch.toString() : '')
  const detailPath = (id: string) => '/kits/' + encodeURIComponent(id) + shopSearch
  const setShopFilter = (id: string) => setParams(current => {
    const next = new URLSearchParams(current)
    if (id) next.set('shop', id)
    else next.delete('shop')
    next.delete('subscription')
    return next
  })
  const preferredShop = selectedShop?.active ? selectedShop.id : undefined
  const inScope = (id: string) => (!selectedShop || id === selectedShop.id) && shops.some(shop => shop.id === id)

  const kits = view?.kits ?? []
  const stock = view?.stock ?? []
  const activeKits = kits.filter(kit => kit.active && kitOfferSchedule(kit))
  const findStock = (kitId: string, shopId: string) => stock.find(row => row.kitId === kitId && row.shopId === shopId)?.quantity ?? 0
  const activeQuantity = (kitId: string) => activeShops.reduce((total, shop) => total + (inScope(shop.id) ? findStock(kitId, shop.id) : 0), 0)
  const scopedStock = stock.filter(row => inScope(row.shopId))
  const sales = (view?.sales ?? []).filter(sale => inScope(sale.shopId))
  const search = textKey(query)
  const matching = (...fields: string[]) => textKey(fields.join(' ')).includes(search)
  const displayedOffers = kits.filter(kit => (kit.active || canEditOffers)
    && matching(kit.name, kit.sku, ...kit.contents.map(part => part.quantity + ' ' + part.name)))
  const currentKit = kitId ? kits.find(kit => kit.id === kitId) : undefined
  const inventory = scopedStock.flatMap(row => {
    const kit = kits.find(item => item.id === row.kitId)
    return kit ? [{ ...row, kit, activeShop: activeShops.some(shop => shop.id === row.shopId) }] : []
  })
  const inventoryRows = inventory.filter(row => matching(row.kit.name, row.kit.sku, shopName(row.shopId)))
  const statuses = inventory.filter(row => row.activeShop && row.kit.active && row.quantity <= row.kit.lowStock)
  const action = params.get('action')
  const actionKit = params.get('kit') ?? kitId
  const actionShop = params.get('boutique') ?? preferredShop
  const paymentSale = sales.find(item => item.id === params.get('vente') && !item.cancellation && kitSaleBalance(item) > 0)
  const clearActionParams = (current: URLSearchParams) => {
    const next = new URLSearchParams(current)
    for (const param of ['action', 'kit', 'boutique', 'vente']) next.delete(param)
    return next
  }
  const startAction = (name: KitAction, context: { kit?: string; boutique?: string; vente?: string } = {}) => {
    setPanel(undefined)
    setParams(current => {
      const next = clearActionParams(current)
      next.set('action', name)
      Object.entries(context).forEach(([key, value]) => { if (value) next.set(key, value) })
      return next
    })
  }
  const closeAction = () => setParams(clearActionParams, { replace: true })
  const sellKit = (id: string) => startAction('vente', { kit: id, boutique: preferredShop })
  const sale = sales.find(item => item.id === params.get('subscription'))
  const openSale = (saleId: string, replace = false) => {
    setPanel(undefined)
    const next = clearActionParams(params)
    next.set('subscription', saleId)
    if (!kitId) next.set('tab', 'sales')
    setParams(next, { replace })
  }
  const closeSale = () => setParams(current => {
    const next = new URLSearchParams(current)
    next.delete('subscription')
    return next
  }, { replace: true })
  const close = () => setPanel(undefined)

  async function run(command: KitCommand, id: string) {
    const next = await saveKitCommand(user.id, command, id)
    setView(next)
    switch (command.kind) {
      case 'offer': setFeedback('Kit enregistré.'); close(); return
      case 'stock': {
        const nextParams = clearActionParams(params)
        nextParams.set('tab', 'stock')
        setParams(nextParams, { replace: true })
        setFeedback('Mouvement enregistré.')
        return
      }
      case 'sale':
        setQuery('')
        setFeedback('Abonnement ouvert. Le stock du shop a été mis à jour.')
        openSale(id, true)
        return
      case 'payment': {
        const updated = next.sales.find(item => item.id === command.saleId)
        setFeedback(updated && kitSaleBalance(updated) === 0 ? 'Versement enregistré. L’abonnement est soldé.' : 'Versement enregistré.')
        openSale(command.saleId, true)
        return
      }
      case 'cancel': setFeedback('Abonnement annulé. Les kits ont été remis en stock.'); close(); return
    }
  }

  const form = { close, run }
  if (action === 'vente' || action === 'stock' || action === 'versement') {
    const backLabel = action === 'stock' ? 'Retour à l’inventaire' : 'Retour aux kits'
    if (!view && !error) return <CreationPage title="Chargement des kits…" backLabel={backLabel} onBack={closeAction}>
      <p role="status">Chargement des données de votre espace…</p>
    </CreationPage>
    const validShop = !actionShop || activeShops.some(shop => shop.id === actionShop)
    const shopAndKit = { initialKit: actionKit, initialShop: actionShop, shops: activeShops, stock: findStock }
    if (view && validShop && activeShops.length && action === 'stock' && canManageStock && kits.length && (!actionKit || kits.some(kit => kit.id === actionKit))) {
      return <KitStockForm {...shopAndKit} kits={kits} run={run} close={closeAction} />
    }
    const subscriptionShops = activeShops.filter(shop => inScope(shop.id))
    if (view && action === 'vente' && subscriptionShops.length && (!actionShop || subscriptionShops.some(shop => shop.id === actionShop))
      && activeKits.length && (!actionKit || activeKits.some(kit => kit.id === actionKit))) {
      return <KitSaleForm {...shopAndKit} shops={subscriptionShops} kits={activeKits} run={run} close={closeAction} />
    }
    if (view && action === 'versement' && paymentSale) return <KitPaymentForm key={paymentSale.id} sale={paymentSale} run={run} close={() => openSale(paymentSale.id, true)} />
    return <CreationPage title="Opération indisponible" backLabel={backLabel} onBack={closeAction}>
      <TableEmptyState icon={Package} title="Impossible d’ouvrir cette opération" description={error || 'Vérifiez que le kit, le shop ou l’abonnement est accessible.'} />
    </CreationPage>
  }
  return <section className={'workspacePage kitsPage' + (kitId ? ' productDetailPage' : '')}>
    {!kitId && <><header className="workspaceHeading workspacePageHeader">
      <div><h1>Kits solaires</h1><p>Consultez les offres, gérez les stocks et suivez les abonnements par shop.</p></div>
      <div className="workspaceActions">
        {canEditOffers && <Link className="button secondary" to={createPath}><Plus size={17} aria-hidden="true" />Ajouter un kit</Link>}
        {tab === 'stock' && canManageStock && <Button secondary disabled={!kits.length || !activeShops.length} onClick={() => startAction('stock', { boutique: preferredShop })}><PackagePlus size={17} aria-hidden="true" />Mouvement de stock</Button>}
        <Button disabled={!activeKits.some(kit => activeQuantity(kit.id) > 0)} onClick={() => startAction('vente', { boutique: preferredShop })}><ShoppingCart size={17} aria-hidden="true" />Nouvel abonnement</Button>
      </div>
    </header>
    {view && <KpiGrid label="Indicateurs des kits">
      <KpiCard icon={Package} label="Offres actives" value={activeKits.length} description="Kits ouverts à la souscription" tone="orange" />
      <KpiCard icon={Boxes} label="Kits en stock" value={inventory.reduce((total, row) => total + row.quantity, 0)}
        description={canManageStock ? `${statuses.length} références en stock bas ou en rupture par shop` : 'Unités dans le périmètre sélectionné'} tone="blue" />
      <KpiCard icon={ReceiptText} label="Abonnements en cours" value={sales.filter(sale => kitSaleBalance(sale) > 0).length} description={canManageStock ? 'Abonnements du périmètre sélectionné' : 'Vos abonnements avec un solde à régler'} tone="green" />
      <KpiCard icon={CircleDollarSign} label="Solde à encaisser" value={kitMoney(sales.reduce((total, sale) => total + kitSaleBalance(sale), 0))} description="Reste dû sur les abonnements" tone="amber" />
    </KpiGrid>}
    <FilterTabs<KitTab> label="Rubriques des kits" value={tab} onChange={value => { setQuery(''); setFeedback(''); setTab(value) }}
      options={[{ value: 'offers', label: 'Offres' }, ...(canManageStock ? [{ value: 'stock' as const, label: 'Inventaire' }] : []), { value: 'sales', label: 'Abonnements' }]} />
    <div className="kitFilters">
      <label><Search size={17} aria-hidden="true" /><Input aria-label="Rechercher" placeholder={tab === 'sales' ? 'Référence, nom du client ou kit…' : 'Nom, référence ou équipement…'} value={query} onChange={event => setQuery(event.target.value)} /></label>
      <Select aria-label="Filtrer par shop" disabled={!shops.length} value={selectedShop?.id ?? ''} onChange={event => setShopFilter(event.target.value)}>
        <option value="">Tous les shops</option>{shops.map(shop => <option key={shop.id} value={shop.id}>{shop.name}</option>)}
      </Select>
    </div></>}
    {error && <p className="kitError" role="alert"><AlertCircle size={17} aria-hidden="true" />{error} <Button secondary onClick={() => window.location.reload()}>Réessayer</Button></p>}
    {feedback && <p className="kitFeedback" role="status"><BadgeCheck size={17} aria-hidden="true" />{feedback}</p>}
    {!view && !error && <p role="status">Chargement des kits…</p>}
    {view && !kitId && tab === 'offers' && <div className="kitOffers">
      {user.organizationId === demoOrganizationId && <p className="kitDemoNote">Tarifs et stocks de démonstration · USD</p>}
      {displayedOffers.length ? <KitOffersTable kits={displayedOffers} available={activeQuantity} detailPath={detailPath}
        open={id => navigate(detailPath(id))} sell={sellKit} />
        : <TableEmptyState icon={Package} title={search ? 'Aucun kit correspondant' : 'Aucun kit à afficher'}
          description={search ? 'Essayez un autre nom ou une autre référence.' : canEditOffers ? 'Ajoutez une offre pour commencer.' : 'Les offres actives apparaîtront ici.'} />}
    </div>}
    {view && !kitId && tab === 'stock' && <KitInventory rows={inventoryRows}
      movements={view.movements.filter(movement => inScope(movement.shopId) && inventoryRows.some(row => row.kit.id === movement.kitId && row.shopId === movement.shopId))}
      shopName={shopName} change={row => startAction('stock', { kit: row.kit.id, boutique: row.shopId })} />}
    {view && !kitId && tab === 'sales' && <KitSales sales={sales.filter(item => matching(kitSaleReference(item.id), item.customer, item.phone, item.kitName, item.sku, shopName(item.shopId)))}
      shopName={shopName} open={openSale} />}
    {currentKit && <KitDetails kit={currentKit} quantity={activeQuantity(currentKit.id)}
      scopeLabel={selectedShop?.name ?? 'Tous les shops accessibles'} tab={detailTab} setTab={setTab}
      stock={scopedStock.filter(row => row.kitId === currentKit.id)} canManageStock={canManageStock}
      canEdit={canEditOffers} edit={() => setPanel({ kind: 'offer', kit: currentKit })} sell={() => sellKit(currentKit.id)}
      shopName={shopName} />}
    {view && kitId && !currentKit && <>
      <TableEmptyState icon={Package} title="Kit introuvable" description="La fiche demandée est indisponible dans votre espace." />
      <Link className="button secondary" to={'/kits' + shopSearch}>Voir les kits</Link>
    </>}
    {panel?.kind === 'offer' && canEditOffers && <KitOfferForm {...form} kit={panel.kit} />}
    {sale && !panel && <KitSaleDetails sale={sale} shopName={shopName} close={closeSale}
      pay={() => startAction('versement', { vente: sale.id })}
      cancel={canManageStock ? () => setPanel({ kind: 'cancel', saleId: sale.id }) : undefined} />}
    {sale && panel?.kind === 'cancel' && panel.saleId === sale.id && canManageStock && <KitCancellationForm sale={sale} {...form} />}
  </section>
}

export function KitsPage() {
  const { user, data } = useAccessSession()
  if (!user || !canOpenKits(user.role)) return null
  return <KitsWorkspace key={user.id + ':' + user.organizationId + ':' + user.role} user={user} shops={visibleShops(user, data)} />
}
