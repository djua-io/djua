import { useState, type ComponentType } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CircleCheck, MapPin, Pencil, Plus, Search, Store, UsersRound } from 'lucide-react'
import { identityName, visibleShops, visibleUsers, type AccessDirectory, type IdentityShop, type IdentityUser } from '../../domain/identity-access'
import { operationalLocationOptions, shopsMatchingOperationalFilters } from '../../domain/operational-filters'
import { kitSaleBalance } from '../../domain/kits'
import { calculateReportMetrics, reportModuleLabels, reportOverviewMetricIds, type OperationalReportModule } from '../../domain/reports'
import { activatableRow, Button, DataTable, DetailCard, FilterTabs, Input, KpiCard, KpiGrid, Select, TableEmptyState } from '../../shared/ui'
import { ReportActivityKpis, ReportMetricCards } from '../reports'
import { readReportRows } from '../reports/data'
import { useKitSales } from '../kits/data'
import { ShopEditor } from './AccessForms'
import { shopCreationPath } from './access-navigation'
import { useAccessSession } from './AccessSession'
import { AccessSettingsPanel } from './AccessSettingsPanel'
import { ShopActivityTable } from './ShopActivityTable'
import { ShopAbout } from './ShopAbout'
import './shop-management.css'

const shopPath = (id: string) => `/shops/${encodeURIComponent(id)}`
const searchKey = (value: string) => value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr')
const byName = new Intl.Collator('fr', { sensitivity: 'base', numeric: true })
const activityModules: OperationalReportModule[] = ['quotes', 'commissioning', 'installations', 'interventions']
const shopTabs = [
  { value: 'about' as const, label: 'À propos' },
  ...activityModules.map(value => ({ value, label: reportModuleLabels[value] })),
  { value: 'kits' as const, label: reportModuleLabels.kits },
  { value: 'agents' as const, label: 'Agents' },
]

function ShopState({ active }: { active: boolean }) {
  return <span className={`accessTag ${active ? 'active' : 'suspended'}`}>{active ? 'Actif' : 'Inactif'}</span>
}

function shopAdministratorNames(members: IdentityUser[]) {
  return members.filter(member => member.role === 'shop-admin' && member.status !== 'suspended').map(identityName)
}

function ShopDirectory({ shops, members }: { shops: IdentityShop[]; members: IdentityUser[] }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [province, setProvince] = useState('')
  const [city, setCity] = useState('')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('name')
  const directory = shops.map(shop => ({ ...shop, province: shop.province || '', agents: members.filter(member => member.shopIds.includes(shop.id)) }))
  const provinces = operationalLocationOptions(directory, 'province')
  const provinceShops = shopsMatchingOperationalFilters(directory, { province, city: '', shopName: '' })
  const cities = operationalLocationOptions(provinceShops, 'city')
  const text = searchKey(query)
  const matches = shopsMatchingOperationalFilters(provinceShops, { province: '', city, shopName: '' })
    .filter(shop => searchKey(`${shop.name} ${shop.code || ''} ${shop.commune}`).includes(text))
  type DirectoryShop = typeof directory[number]
  const sorting = {
    name: (a: DirectoryShop, b: DirectoryShop) => byName.compare(a.name, b.name),
    province: (a: DirectoryShop, b: DirectoryShop) => byName.compare(a.province, b.province),
    city: (a: DirectoryShop, b: DirectoryShop) => byName.compare(a.city, b.city),
    agents: (a: DirectoryShop, b: DirectoryShop) => b.agents.length - a.agents.length,
  }
  const compare = sorting[sort as keyof typeof sorting] ?? sorting.name
  const visible = matches.filter(shop => status === 'all' || shop.active === (status === 'active')).sort((a, b) => compare(a, b) || sorting.name(a, b))
  const memberCount = new Set(directory.flatMap(shop => shop.agents.map(agent => agent.id))).size
  const reset = () => { setQuery(''); setProvince(''); setCity(''); setStatus('all') }

  return <section className="workspacePage shopManagementPage">
    <header className="workspaceHeading workspacePageHeader">
      <div><h1>Shops</h1><p>Gérez les points de vente et les équipes de votre organisation.</p></div>
      <div className="workspaceActions"><Link className="button" to={shopCreationPath}><Plus size={18} />Ajouter un shop</Link></div>
    </header>
    <KpiGrid label="Réseau de shops">
      <KpiCard icon={Store} label="Shops" value={shops.length} description="Points de vente de l’organisation" tone="orange" />
      <KpiCard icon={CircleCheck} label="Shops actifs" value={shops.filter(shop => shop.active).length} description="Points de vente en activité" tone="green" />
      <KpiCard icon={UsersRound} label="Agents" value={memberCount} description="Membres rattachés à un shop" tone="blue" />
      <KpiCard icon={MapPin} label="Villes couvertes" value={operationalLocationOptions(directory, 'city').length} description="Villes avec au moins un shop" tone="purple" />
    </KpiGrid>
    <DetailCard title="Annuaire des shops">
      <div className="shopDirectoryFilters">
        <label>Rechercher<span className="shopDirectorySearch"><Search size={16} aria-hidden="true" /><Input value={query} placeholder="Nom, code ou commune…" onChange={event => setQuery(event.target.value)} /></span></label>
        <label>Province<Select aria-label="Province" value={province} onChange={event => { setProvince(event.target.value); setCity('') }}><option value="">Toutes les provinces</option>{provinces.map(option => <option key={option}>{option}</option>)}</Select></label>
        <label>Ville<Select aria-label="Ville" value={city} onChange={event => setCity(event.target.value)}><option value="">Toutes les villes</option>{cities.map(option => <option key={option}>{option}</option>)}</Select></label>
        <label>Trier par<Select aria-label="Trier par" value={sort} onChange={event => setSort(event.target.value)}><option value="name">Nom (A–Z)</option><option value="province">Province (A–Z)</option><option value="city">Ville (A–Z)</option><option value="agents">Nombre d’agents</option></Select></label>
      </div>
      <FilterTabs label="État des shops" value={status} onChange={setStatus} options={[
        { value: 'all', label: 'Tous', count: matches.length },
        { value: 'active', label: 'Actifs', count: matches.filter(shop => shop.active).length },
        { value: 'inactive', label: 'Inactifs', count: matches.filter(shop => !shop.active).length },
      ]} />
      {visible.length > 0 ? <div className="accessTableScroll"><DataTable className="accessTable shopDirectoryTable" aria-label="Annuaire des shops">
        <thead><tr><th scope="col">Shop</th><th scope="col">Province</th><th scope="col">Ville</th><th scope="col">Responsables</th><th scope="col">Agents</th><th scope="col">État</th><th scope="col">Actions</th></tr></thead>
        <tbody>{visible.map(shop => <tr key={shop.id} aria-label={`Ouvrir ${shop.name}`} {...activatableRow(() => navigate(shopPath(shop.id)))}>
          <td><b>{shop.name}</b>{shop.code && <small>{shop.code}</small>}</td>
          <td>{shop.province || 'Non renseignée'}</td>
          <td>{shop.city}{shop.commune && <small>{shop.commune}</small>}</td>
          <td>{shopAdministratorNames(shop.agents).join(', ') || '—'}</td>
          <td>{shop.agents.length}</td>
          <td><ShopState active={shop.active} /></td>
          <td><Link className="button secondary shopDirectoryLink" to={shopPath(shop.id)} aria-label={`Voir la fiche de ${shop.name}`}>Voir la fiche<ArrowRight size={15} /></Link></td>
        </tr>)}</tbody>
      </DataTable></div> : <TableEmptyState icon={Store} title="Aucun shop trouvé" description={shops.length ? 'Modifiez les filtres pour afficher d’autres shops.' : 'Ajoutez un shop pour pouvoir y rattacher ses agents.'} onReset={shops.length ? reset : undefined} />}
    </DetailCard>
  </section>
}

type KitsPanel = ComponentType<{ shop: IdentityShop; actorId: string }>

function ShopDetails({ shop, user, data, KitsPanel }: { shop: IdentityShop; user: IdentityUser; data: AccessDirectory; KitsPanel: KitsPanel }) {
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const { state } = useLocation()
  const [params, setParams] = useSearchParams()
  const tab = shopTabs.find(item => item.value === params.get('tab'))?.value ?? shopTabs[0].value
  const rows = readReportRows().filter(row => row.shopId === shop.id)
  const activityRows = rows.filter(row => row.module === tab)
  const overview = calculateReportMetrics(rows).filter(metric => reportOverviewMetricIds.includes(metric.id))
  const { sales, error: kitError } = useKitSales(user.id)
  const shopSubscriptions = sales?.filter(sale => sale.shopId === shop.id && !sale.cancellation)
  overview.push({
    id: 'kits-sold', module: 'kits', label: 'Kits souscrits', unit: 'number',
    value: shopSubscriptions?.reduce((quantity, sale) => quantity + sale.quantity, 0) ?? null,
    detail: shopSubscriptions ? `${shopSubscriptions.filter(sale => kitSaleBalance(sale) > 0).length} en cours · ${shopSubscriptions.filter(sale => kitSaleBalance(sale) === 0).length} soldés`
      : kitError ? 'Abonnements indisponibles' : 'Chargement des abonnements…',
  })
  const location = [shop.commune, shop.city, shop.province].filter(Boolean)

  return <section className="workspacePage shopManagementPage">
    <Link className="shopBackLink" to="/shops"><ArrowLeft size={16} />Retour aux shops</Link>
    <header className="workspaceHeading workspacePageHeader">
      <div><div className="shopDetailTitle"><h1>{shop.name}</h1><ShopState active={shop.active} /></div>{location.length > 0 && <p>{[...new Set(location)].join(' · ')}</p>}</div>
      <div className="workspaceActions"><Button secondary onClick={() => setEditing(true)}><Pencil size={16} />Modifier le shop</Button></div>
    </header>
    <ReportMetricCards metrics={overview} label="Activité du shop" />
    <FilterTabs label="Rubriques du shop" options={shopTabs} value={tab} onChange={value => {
      const next = new URLSearchParams(params)
      next.set('tab', value)
      setParams(next)
    }} />
    {(saved || state?.created) && <p role="status" className="accessSuccess"><CircleCheck size={17} />{saved ? 'Shop mis à jour.' : 'Shop créé.'}</p>}
    {tab === 'about' ? <ShopAbout shop={shop} administrators={shopAdministratorNames(visibleUsers(user, data).filter(member => member.shopIds.includes(shop.id)))} />
      : tab === 'agents' ? <AccessSettingsPanel user={user} data={data} section="access" shopId={shop.id} />
      : tab === 'kits' ? <KitsPanel shop={shop} actorId={user.id} />
      : <>
        <ReportActivityKpis module={tab} rows={activityRows} />
        <ShopActivityTable module={tab} rows={activityRows} />
      </>}
    {editing && <ShopEditor shop={shop} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setSaved(true) }} />}
  </section>
}

export function ShopManagementPage({ KitsPanel }: { KitsPanel: KitsPanel }) {
  const { user, data } = useAccessSession()
  const { shopId } = useParams()
  if (user?.role !== 'admin') return null

  const shops = visibleShops(user, data)
  if (!shopId) return <ShopDirectory shops={shops} members={visibleUsers(user, data)} />

  const shop = shops.find(item => item.id === shopId)
  if (shop) return <ShopDetails key={user.id + ':' + shop.id} shop={shop} user={user} data={data} KitsPanel={KitsPanel} />

  return <section className="workspacePage shopManagementPage"><TableEmptyState icon={Store} title="Shop introuvable" description="Ce shop n’est pas disponible dans votre organisation." /><Link className="shopBackLink" to="/shops"><ArrowLeft size={16} />Retour aux shops</Link></section>
}
