import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import * as I from 'lucide-react'
import type { CatalogueProduct } from '../../domain/catalogue'
import { Button, ProductDetailLayout, ProductDetailPanel, TableEmptyState } from '../../shared/ui'
import { isDemoWorkspace } from '../access/workspace'
import { getCatalogueProducts, setCatalogueProductState } from './catalogue-records'
import { CatalogueSizingSpecs } from './CatalogueSizingSpecs'

const productTabs = [
  { value: 'overview', label: 'Vue d’ensemble' },
  { value: 'technical', label: 'Caractéristiques techniques' },
  { value: 'usage', label: 'Utilisation dans Djúa' },
] as const
type ProductTab = typeof productTabs[number]['value']

const categoryIcons = { 'Panneaux solaires': I.Sun, Batteries: I.Battery, Onduleurs: I.Activity, Accessoires: I.Box }

function ProductDetails({ product }: { product: CatalogueProduct }) {
  const navigate = useNavigate()
  const [active, setActive] = useState(product.active)
  const [used, setUsed] = useState(product.used)
  const [tab, setTab] = useState<ProductTab>('overview')
  const toggleProductStatus = () => {
    setCatalogueProductState(product.name, { active: !active })
    setActive(!active)
  }
  const [brand, reference] = product.brand.split(' · ')
  const [technicalVoltage, technicalType] = product.detail.split(' · ')
  const categoryLabel = product.category === 'Panneaux solaires' ? 'Panneau solaire' : product.category.slice(0, -1)
  const categoryDetails={
    'Panneaux solaires':{metrics:[{icon:I.Zap,label:'Puissance nominale',value:product.power},{icon:I.Settings,label:'Technologie',value:product.detail},{icon:I.Tag,label:'Prix de vente',value:product.price},{icon:I.ShieldCheck,label:'Garantie',value:'10 ans'}],technical:[['Puissance nominale',product.power],['Tension nominale','41,5 V'],['Rendement','21,4 %'],['Technologie',product.detail],['Courant max','14,5 A'],['Poids','31 kg']],advice:'Les produits complets et actifs sont prioritaires dans les recommandations de Djúa. Veillez à maintenir vos informations à jour pour maximiser leur visibilité auprès de vos clients.',usage:'56 recommandations'},
    'Batteries':{metrics:[{icon:I.Battery,label:'Capacité',value:product.power},{icon:I.Zap,label:'Tension nominale',value:technicalVoltage||'48 V'},{icon:I.Settings,label:'Technologie',value:technicalType||'LiFePO₄'},{icon:I.ShieldCheck,label:'Garantie',value:'5 ans'}],technical:[['Capacité',product.power],['Tension nominale',technicalVoltage||'48 V'],['Technologie',technicalType||'LiFePO₄'],['Capacité (Ah)','100 Ah'],['Profondeur de décharge recommandée','80 %'],['Poids','45 kg']],advice:'Les produits de batteries doivent avoir des informations complètes sur la capacité, la tension et la technologie. Veillez à maintenir ces informations à jour pour maximiser leur visibilité auprès de vos clients.',usage:'42 recommandations'},
    'Onduleurs':{metrics:[{icon:I.Zap,label:'Puissance nominale',value:product.power},{icon:I.Battery,label:'Tension batterie',value:technicalVoltage||'48 V'},{icon:I.Settings,label:'Type',value:technicalType||'Hybride'},{icon:I.ShieldCheck,label:'Garantie',value:'5 ans'}],technical:[['Puissance nominale',product.power],['Tension batterie',technicalVoltage||'48 V'],['Type',technicalType||'Hybride'],['Tension de sortie AC','220 V'],['Puissance de crête','6000 W'],['Poids','18 kg']],advice:'Les onduleurs doivent avoir des informations complètes sur la puissance nominale, la tension batterie et le type. Veillez à maintenir ces informations à jour pour maximiser leur visibilité auprès de vos clients.',usage:'38 recommandations'},
    'Accessoires':{metrics:[{icon:I.Settings,label:"Type d’accessoire",value:'Câblage'},{icon:I.Ruler,label:'Longueur',value:'10 m'},{icon:I.Layers,label:'Section',value:'4 mm²'},{icon:I.ShieldCheck,label:'Garantie',value:'1 an'}],technical:[["Type d’accessoire",'Câblage'],['Longueur','10 m'],['Section','4 mm²'],['Compatibilité système','12/24/48 V'],['Utilisation','Intérieur / extérieur'],['Poids','2 kg']],advice:'Les produits accessoires doivent avoir des informations complètes sur leur type, leurs dimensions et leur compatibilité système. Veillez à maintenir ces informations à jour pour maximiser leur visibilité auprès de vos clients.',usage:'19 recommandations'}
  }[product.category]
  const metrics = [
    categoryDetails.metrics[0], categoryDetails.metrics[1],
    { icon: I.Settings, label: categoryDetails.technical[2][0], value: categoryDetails.technical[2][1] },
    { icon: I.Tag, label: 'Prix de vente', value: product.price },
  ]
  const status = <span className={'catalogueStatus ' + (active ? 'active' : 'inactive')}><i />{active ? 'Actif' : 'Inactif'}</span>
  const renderTechnical = tab === 'overview' || tab === 'technical'
  const renderUsage = tab === 'overview' || tab === 'usage'

  return <section className="workspacePage productDetailPage">
    <ProductDetailLayout title={product.name} metadata={<>
      <span>{brand}</span>{reference && <><span aria-hidden="true">•</span><span>{reference}</span></>}{status}
      <label className="productDetailSwitch"><span className="catalogueSwitch"><input type="checkbox" checked={used} onChange={() => setUsed(!used)} /><i /></span>Utilisé pour les recommandations</label>
    </>} actions={<>
      <Button secondary onClick={() => navigate('/produits/nouveau')}><I.Pencil size={16} aria-hidden="true" />Modifier</Button>
      <button type="button" className={'productDeactivate ' + (!active ? 'activate' : '')} onClick={toggleProductStatus}>
        <I.Power size={17} aria-hidden="true" />{active ? 'Désactiver' : 'Activer'}
      </button>
    </>} visual={<img src={product.image} alt="" />} metrics={metrics} metricsLabel="Indicateurs du produit"
    tabs={[...productTabs]} tabsLabel="Rubriques du produit" currentTab={tab} onTabChange={setTab}
    sidebarLabel="Résumé du produit" sidebar={<>
      <ProductDetailPanel title="Résumé du produit" icon={categoryIcons[product.category]} summary>
        <dl>
          <dt>Catégorie</dt><dd>{categoryLabel}</dd><dt>Marque</dt><dd>{brand}</dd>
          <dt>Référence</dt><dd>{reference}</dd><dt>Prix de vente</dt><dd>{product.price}</dd><dt>Statut</dt><dd>{status}</dd>
          <dt>Utilisé pour les recommandations</dt><dd><span className="catalogueSwitch" aria-hidden="true"><input type="checkbox" tabIndex={-1} checked={used} readOnly /><i /></span>{used ? 'Oui' : 'Non'}</dd>
        </dl>
      </ProductDetailPanel>
      <section className="productDetailState">
        <header><I.Database size={22} aria-hidden="true" /><h2>État du produit</h2><button type="button">Voir les détails</button></header>
        <div><i><span /></i><strong>100 %</strong></div>
        {['Informations générales', 'Caractéristiques principales', 'Caractéristiques avancées', 'Utilisation dans Djúa'].map((item, index) => <p key={item}>
          <I.CheckCircle2 size={18} aria-hidden="true" />{item}<small>{['5/5', '4/4', '2/2', '2/2'][index]}</small>
        </p>)}
      </section>
      {isDemoWorkspace() && <section className="productDetailRecent">
        <header><I.Clock3 size={22} aria-hidden="true" /><h2>Utilisation récente</h2></header>
        <p><I.UsersRound size={18} aria-hidden="true" /><span>Recommandé pour Maison de Jean Kabeya</span><small>Il y a 2 heures</small></p>
        <p><I.FileText size={18} aria-hidden="true" /><span>Ajouté au devis OE-2026-00847</span><small>Il y a 1 jour</small></p>
        <p><I.Eye size={18} aria-hidden="true" /><span>Consulté aujourd’hui</span><small>Il y a 3 heures</small></p>
      </section>}
      <section className="productDetailAdvice"><I.Lightbulb size={24} aria-hidden="true" /><span><h2>Conseil Djúa</h2><p>{categoryDetails.advice}</p></span></section>
    </>}>
      {tab === 'overview' && <ProductDetailPanel title="Informations générales" icon={I.FileText}>
        <div className="productDetailData">
          <span><small>Nom du produit</small><b>{product.name}</b></span><span><small>Marque</small><b>{brand}</b></span>
          <span><small>Référence / Modèle</small><b>{reference}</b></span><span><small>SKU</small><b>OE-{reference}</b></span>
          <span><small>Catégorie</small><b>{categoryLabel}</b></span><span><small>Prix de vente</small><b>{product.price}</b></span>
        </div>
      </ProductDetailPanel>}
      {renderTechnical && <ProductDetailPanel title="Caractéristiques techniques" icon={I.Settings}>
        <div className="productDetailData">{categoryDetails.technical.map(([label, value]) => <span key={label}><small>{label}</small><b>{value}</b></span>)}</div>
        <button type="button" className="productAdvancedButton"><I.ChevronDown size={17} aria-hidden="true" />Voir les caractéristiques avancées</button>
      </ProductDetailPanel>}
      {tab === 'technical' && <CatalogueSizingSpecs product={product} />}
      {renderUsage && <ProductDetailPanel title="Utilisation dans Djúa" icon={I.BarChart3} className="productDetailUsage">
        <div className="productDetailData">
          <span><small>Utilisé pour les recommandations</small><b><I.CheckCircle2 size={17} aria-hidden="true" />Oui</b></span>
          <span><small>Statut du produit</small><b><I.CheckCircle2 size={17} aria-hidden="true" />{active ? 'Actif' : 'Inactif'}</b></span>
          <span><small>Complétude des données</small><b className="productComplete">100 %</b></span>
          <span><small>Utilisé dans</small><b>{categoryDetails.usage}</b></span>
          <span><small>Dernière utilisation</small><b>Aujourd’hui</b></span>
        </div>
        <p><I.Info size={18} aria-hidden="true" />Seuls les produits actifs et complets sont proposés dans les recommandations.</p>
      </ProductDetailPanel>}
    </ProductDetailLayout>
  </section>
}

export function CatalogueProductDetailPage() {
  const { id } = useParams()
  const product = getCatalogueProducts().find(item => item.name === id)
  if (product) return <ProductDetails key={product.name} product={product} />
  return <section className="workspacePage productDetailPage">
    <TableEmptyState icon={I.PackageSearch} title="Produit introuvable" description="Cette fiche est indisponible dans le catalogue." />
    <Link className="button secondary" to="/produits">Retour au catalogue</Link>
  </section>
}
