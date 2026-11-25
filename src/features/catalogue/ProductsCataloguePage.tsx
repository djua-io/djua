import { isDemoWorkspace } from '../access/workspace'
import { CatalogueImport } from './CatalogueImport'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as I from 'lucide-react'
import type { CatalogueCategory, CatalogueProduct } from '../../domain/catalogue'
import { FilterPopover, FilterTabs, Select, TableEmptyState } from '../../shared/ui'
import { catalogueProducts, catalogueCategories, getCatalogueProducts, setCatalogueProductState } from './catalogue-records'
import './catalogue-filters.css'

function CatalogueCategoryPill({category}:{category:Exclude<CatalogueCategory,'Tous'>}){const Icon=category==='Panneaux solaires'?I.Sun:category==='Batteries'?I.Battery:category==='Onduleurs'?I.Activity:I.Box;return <span className={'catalogueCategoryPill '+(category==='Panneaux solaires'?'solar':category==='Batteries'?'battery':category==='Onduleurs'?'inverter':'accessory')}><Icon size={13}/>{category==='Panneaux solaires'?'Panneau solaire':category.slice(0,-1)}</span>}
export function ProductsCataloguePage(){
  const navigate=useNavigate()
  const [products,setProducts]=useState<CatalogueProduct[]>(getCatalogueProducts)
  const [category,setCategory]=useState<CatalogueCategory>('Tous')
  const [query,setQuery]=useState('')
  const [status,setStatus]=useState('Tous')
  const [usage,setUsage]=useState('Tous')
  const [sort,setSort]=useState('Nom (A → Z)')
  const [openAction,setOpenAction]=useState<string|null>(null)
  const [enabled,setEnabled]=useState(()=>Object.fromEntries(products.map((product,index)=>[index,product.used])))
  const visibleProducts=products.filter(product=>{
    const matchesCategory=category==='Tous'||product.category===category
    const matchesQuery=`${product.name} ${product.brand}`.toLowerCase().includes(query.toLowerCase())
    const matchesStatus=status==='Tous'||(status==='Actif'?product.active:!product.active)
    const matchesUsage=usage==='Tous'||(usage==='Utilisés'?enabled[products.indexOf(product)]:!enabled[products.indexOf(product)])
    return matchesCategory&&matchesQuery&&matchesStatus&&matchesUsage
  })
  const sortedProducts=[...visibleProducts].sort((first,second)=>sort==='Prix croissant'?Number.parseFloat(first.price)-Number.parseFloat(second.price):sort==='Prix décroissant'?Number.parseFloat(second.price)-Number.parseFloat(first.price):first.name.localeCompare(second.name,'fr'))
  const toggleProductStatus=(target:CatalogueProduct)=>{const active=!target.active;setCatalogueProductState(target.name,{active});setProducts(current=>current.map(product=>product.name===target.name?{...product,active}:product));setOpenAction(null)}
  const duplicateProduct=(target:CatalogueProduct)=>{const duplicate={...target,name:`${target.name} — copie`};setProducts(current=>[...current,duplicate]);setEnabled(current=>({...current,[products.length]:Boolean(enabled[products.indexOf(target)])}));setOpenAction(null)}
  const removeProduct=(target:CatalogueProduct)=>{if(!window.confirm(`Supprimer « ${target.name} » du catalogue ?`))return;setProducts(current=>current.filter(product=>product!==target));setOpenAction(null)}
  return <section className="workspacePage cataloguePage">
    <header className="workspaceHeading catalogueHead"><div><h1>Catalogue de produits</h1><p>Gérez les équipements utilisés par Djúa pour construire les recommandations.</p></div><div><CatalogueImport onImported={()=>{const next=getCatalogueProducts();setProducts(next);setEnabled(Object.fromEntries(next.map((p,index)=>[index,p.used])))}}/><button type="button" className="catalogueAdd" onClick={()=>navigate('/produits/nouveau')}><I.Plus size={18}/>Ajouter un produit</button></div></header>
    <div className="catalogueLayout">
      <div className="catalogueMain">
        
        <div className="catalogueFilters"><label><I.Search size={19}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Rechercher un produit, une marque…"/></label><FilterPopover title="Filtrer les produits" value={{ status, usage }} defaults={{ status: 'Tous', usage: 'Tous' }} onApply={draft => { setStatus(draft.status); setUsage(draft.usage) }} activeCount={Number(status !== 'Tous') + Number(usage !== 'Tous')}>
          {(draft, setDraft) => <><label>Statut du produit<Select value={draft.status} onChange={event => setDraft(current => ({ ...current, status: event.target.value }))}><option>Tous</option><option>Actif</option><option>Inactif</option></Select></label><label>Utilisation dans les recommandations<Select value={draft.usage} onChange={event => setDraft(current => ({ ...current, usage: event.target.value }))}><option>Tous</option><option>Utilisés</option><option>Non utilisés</option></Select></label></>}
        </FilterPopover><select aria-label="Trier les produits" value={sort} onChange={event=>setSort(event.target.value)}><option>Nom (A → Z)</option><option>Prix croissant</option><option>Prix décroissant</option></select></div>
        <section className="catalogueTableWrap"><FilterTabs label="Catégories de produits" value={category} onChange={setCategory} options={catalogueCategories.map(label=>({value:label,label,count:label==='Tous'?products.length:products.filter(product=>product.category===label).length}))}/><table className="catalogueTable"><thead><tr><th><input type="checkbox" aria-label="Sélectionner tous les produits"/></th><th>Produit</th><th>Catégorie</th><th>Caractéristiques clés</th><th>Prix (USD)</th><th>Statut</th><th>Utilisé pour les<br/>recommandations</th><th>Actions</th></tr></thead><tbody>{sortedProducts.map(product=>{const index=products.indexOf(product);const menuOpen=openAction===product.name;return <tr key={product.name} className="catalogueClickableRow" onClick={event=>{if((event.target as HTMLElement).closest('input,button,label'))return;navigate('/produits/'+encodeURIComponent(product.name))}}><td><input type="checkbox" aria-label={'Sélectionner '+product.name}/></td><td><button type="button" className="catalogueOpenProduct" onClick={()=>navigate('/produits/'+encodeURIComponent(product.name))} aria-label={'Voir '+product.name}><span className="catalogueProduct"><img src={product.image} alt=""/><span><b>{product.name}</b><small>{product.brand}</small></span></span></button></td><td><CatalogueCategoryPill category={product.category}/></td><td><span className="catalogueSpecs"><b>{product.power}</b><small>{product.detail}</small></span></td><td><b>{product.price}</b></td><td><span className={'catalogueStatus '+(product.active?'active':'inactive')}><i/>{product.active?'Actif':'Inactif'}</span></td><td><label className="catalogueSwitch"><input type="checkbox" checked={Boolean(enabled[index])} onChange={()=>setEnabled(current=>({...current,[index]:!current[index]}))} aria-label={'Utiliser '+product.name+' pour les recommandations'}/><i/></label></td><td className="catalogueActionCell"><button type="button" className="catalogueMore" aria-label={'Actions pour '+product.name} aria-expanded={menuOpen} onClick={()=>setOpenAction(current=>current===product.name?null:product.name)}><I.MoreHorizontal size={20}/></button>{menuOpen&&<div className="catalogueActionMenu" role="menu" aria-label={'Actions pour '+product.name}><button type="button" role="menuitem" onClick={()=>navigate('/produits/'+encodeURIComponent(product.name))}><I.Eye size={15}/>Voir le détail</button><button type="button" role="menuitem" onClick={()=>toggleProductStatus(product)}><I.Power size={15}/>{product.active?'Désactiver':'Activer'}</button><button type="button" role="menuitem" onClick={()=>duplicateProduct(product)}><I.Copy size={15}/>Dupliquer</button><button type="button" role="menuitem" className="danger" onClick={()=>removeProduct(product)}><I.Trash2 size={15}/>Supprimer</button></div>}</td></tr>})}</tbody></table>{visibleProducts.length===0&&<TableEmptyState icon={I.PackageSearch} title="Aucun produit trouvé" description="Modifiez les filtres ou recherchez un autre produit ou une autre marque." onReset={()=>{setQuery('');setCategory('Tous');setStatus('Tous');setUsage('Tous')}}/>}<footer><span>Affichage de {visibleProducts.length} sur {products.length} produits</span><nav aria-label="Pagination"><button><I.ChevronLeft size={17}/></button><button className="current">1</button><button>2</button><button>3</button><button><I.ChevronRight size={17}/></button></nav></footer></section>
      </div>
      <aside className="catalogueRail">
        {isDemoWorkspace() && <section>
          <header><h2>Produits les plus utilisés</h2><small>30 derniers jours</small></header>
          {catalogueProducts.slice(0,5).map((product,index)=><Link className="cataloguePopular" key={product.name} to={'/produits/'+encodeURIComponent(product.name)} aria-label={'Voir le détail de '+product.name}><em>{index+1}</em><img src={product.image} alt=""/><span><b>{product.name}</b><small>{product.brand}</small></span><strong>{[56,42,38,27,19][index]} fois</strong></Link>)}
        </section>}
        <section className="catalogueHelp"><I.BookOpen size={25}/><span><b>Besoin d’aide ?</b><p>Découvrez comment bien renseigner vos produits dans notre guide.</p><button>Voir le guide <I.ExternalLink size={14}/></button></span></section>
      </aside>
    </div>
  </section>
}
