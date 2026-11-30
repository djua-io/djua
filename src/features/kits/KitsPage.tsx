import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AlertCircle, BadgeCheck, Boxes, CircleDollarSign, Package, PackagePlus, Plus, ReceiptText, Search, ShoppingCart } from 'lucide-react'
import { Button, FilterTabs, Input, KpiCard, KpiGrid, Select, TableEmptyState } from '../../shared/ui'
import { useAccessSession } from '../access'
import { canManageKitStock, canOpenKits, kitSaleBalance, kitSaleReference, type Kit, type KitCommand } from '../../domain/kits'
import { visibleShops, type IdentityShop, type IdentityUser } from '../../domain/identity-access'
import { demoOrganizationId } from '../../domain/workspace-access'
import { KitCancellationForm, KitPaymentForm, KitSaleForm, KitStockForm } from './KitsForms'
import { KitOfferForm } from './KitOfferEditor'
import { KitInventory, KitOffersTable, KitSaleDetails, KitSales } from './KitsTables'
import { KitDetails, type KitDetailsTab } from './KitDetails'
import { readKits, saveKitCommand, subscribeToKits, type KitsView } from './kits-repository'
import { kitMoney } from './kit-format'
import './kits.css'

type KitTab = 'offers' | 'stock' | 'sales'
type Panel =
  | { kind: 'offer'; kit: Kit }
  | { kind: 'stock' | 'sale'; kitId?: string; shopId?: string }
  | { kind: 'details' | 'payment' | 'cancel'; saleId: string }

const textKey = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr').trim()

function KitsWorkspace({ user, shops }: { user: IdentityUser; shops: IdentityShop[] }) {
  const navigate = useNavigate()
  const { kitId } = useParams()
  const { state } = useLocation()
  const [view, setView] = useState<KitsView>()
  const [error, setError] = useState('')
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
    return next
  })
  const preferredShop = selectedShop?.active ? selectedShop.id : undefined
  const inScope = (id: string) => (!selectedShop || id === selectedShop.id) && shops.some(shop => shop.id === id)

  useEffect(() => {
    let version = 0
    const refresh = () => {
      const request = ++version
      readKits(user.id).then(next => {
        if (request !== version) return
        setView(next)
        setError('')
      }).catch(() => {
        if (request === version) setError('Le registre des kits est indisponible. Réessayez.')
      })
    }
    refresh()
    const unsubscribe = subscribeToKits(refresh)
    return () => { version++; unsubscribe() }
  }, [user.id, user.role, user.organizationId])

  const kits = view?.kits ?? []
  const stock = view?.stock ?? []
  const activeKits = kits.filter(kit => kit.active)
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
  const openSale = (saleId: string) => setPanel({ kind: 'details', saleId })
  const sellKit = (id: string) => setPanel({ kind: 'sale', kitId: id, shopId: preferredShop })
  const sale = panel && 'saleId' in panel ? view?.sales.find(item => item.id === panel.saleId && shops.some(shop => shop.id === item.shopId)) : undefined
  const close = () => setPanel(undefined)

  async function run(command: KitCommand, id: string) {
    const next = await saveKitCommand(user.id, command, id)
    setView(next)
    switch (command.kind) {
      case 'offer': setFeedback('Kit enregistré.'); close(); return
      case 'stock': setFeedback('Mouvement enregistré.'); setTab('stock'); close(); return
      case 'sale':
        if (!kitId) {
          const filters = new URLSearchParams({ tab: 'sales' })
          if (selectedShop?.id === command.shopId) filters.set('shop', command.shopId)
          setParams(filters)
          setQuery('')
        }
        setFeedback('Vente enregistrée. Le stock du shop a été mis à jour.')
        openSale(id)
        return
      case 'payment': setFeedback('Versement enregistré.'); openSale(command.saleId); return
      case 'cancel': setFeedback('Vente annulée. Les kits ont été remis en stock.'); openSale(command.saleId); return
    }
  }

  const form = { close, run }
  const shopAndKit = panel && (panel.kind === 'sale' || panel.kind === 'stock') ? { initialKit: panel.kitId, initialShop: panel.shopId, shops: activeShops, stock: findStock } : undefined
  return <section className={'workspacePage kitsPage' + (kitId ? ' productDetailPage' : '')}>
    {!kitId && <><header className="workspaceHeading workspacePageHeader">
      <div><h1>Kits solaires</h1><p>Consultez les offres et enregistrez les ventes de kits par shop.</p></div>
      <div className="workspaceActions">
        {canEditOffers && <Link className="button secondary" to={createPath}><Plus size={17} aria-hidden="true" />Ajouter un kit</Link>}
        {tab === 'stock' && canManageStock && <Button secondary disabled={!kits.length || !activeShops.length} onClick={() => setPanel({ kind: 'stock', shopId: preferredShop })}><PackagePlus size={17} aria-hidden="true" />Mouvement de stock</Button>}
        <Button disabled={!activeKits.some(kit => activeQuantity(kit.id) > 0)} onClick={() => setPanel({ kind: 'sale', shopId: preferredShop })}><ShoppingCart size={17} aria-hidden="true" />Nouvelle vente</Button>
      </div>
    </header>
    {view && <KpiGrid label="Indicateurs des kits">
      <KpiCard icon={Package} label="Offres actives" value={activeKits.length} description="Kits proposés à la vente" tone="orange" />
      <KpiCard icon={Boxes} label="Kits en stock" value={inventory.reduce((total, row) => total + row.quantity, 0)}
        description={canManageStock ? `${statuses.length} références en stock bas ou en rupture par shop` : 'Unités dans le périmètre sélectionné'} tone="blue" />
      <KpiCard icon={ReceiptText} label="Ventes enregistrées" value={sales.filter(sale => !sale.cancellation).length} description={canManageStock ? 'Ventes du périmètre sélectionné' : 'Vos ventes de kits'} tone="green" />
      <KpiCard icon={CircleDollarSign} label="Solde à encaisser" value={kitMoney(sales.reduce((total, sale) => total + kitSaleBalance(sale), 0))} description="Reste dû sur les ventes" tone="amber" />
    </KpiGrid>}
    <FilterTabs<KitTab> label="Rubriques des kits" value={tab} onChange={value => { setQuery(''); setFeedback(''); setTab(value) }}
      options={[{ value: 'offers', label: 'Offres' }, ...(canManageStock ? [{ value: 'stock' as const, label: 'Inventaire' }] : []), { value: 'sales', label: 'Ventes' }]} />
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
      shopName={shopName} change={row => setPanel({ kind: 'stock', kitId: row.kit.id, shopId: row.shopId })} />}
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
    {panel?.kind === 'stock' && canManageStock && shopAndKit && <KitStockForm {...form} {...shopAndKit} kits={kits} />}
    {panel?.kind === 'sale' && shopAndKit && <KitSaleForm {...form} {...shopAndKit} kits={activeKits} />}
    {sale && panel?.kind === 'details' && <KitSaleDetails sale={sale} shopName={shopName} close={close}
      pay={() => setPanel({ kind: 'payment', saleId: sale.id })}
      cancel={canManageStock ? () => setPanel({ kind: 'cancel', saleId: sale.id }) : undefined} />}
    {sale && panel?.kind === 'payment' && <KitPaymentForm sale={sale} {...form} close={() => openSale(sale.id)} />}
    {sale && panel?.kind === 'cancel' && canManageStock && <KitCancellationForm sale={sale} {...form} close={() => openSale(sale.id)} />}
  </section>
}

export function KitsPage() {
  const { user, data } = useAccessSession()
  if (!user || !canOpenKits(user.role)) return null
  return <KitsWorkspace user={user} shops={visibleShops(user, data)} />
}
