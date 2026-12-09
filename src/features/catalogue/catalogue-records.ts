import type { CatalogueCategory, CatalogueProduct } from '../../domain/catalogue'
import { isDemoWorkspace, workspaceStorage as store } from '../access/workspace'
const solarPanelsProduct = new URL('../../assets/solar-panels-product.png', import.meta.url).href
const batteryProduct = new URL('../../assets/battery-product.png', import.meta.url).href
const inverterProduct = new URL('../../assets/inverter-product.png', import.meta.url).href
const solarCableKit = new URL('../../assets/solar-cable-kit.png', import.meta.url).href

export const catalogueProducts:CatalogueProduct[]=[
  {name:'Panneau solaire 600 W',brand:'Orange Solar · PS600',category:'Panneaux solaires',power:'600 W',detail:'Monocristallin',price:'320 $',image:solarPanelsProduct,active:true,used:true},
  {name:'Panneau solaire 450 W',brand:'SolarTech · ST450',category:'Panneaux solaires',power:'450 W',detail:'Monocristallin',price:'245 $',image:solarPanelsProduct,active:true,used:true},
  {name:'Panneau solaire 550 W',brand:'Jinko · JKM550',category:'Panneaux solaires',power:'550 W',detail:'Monocristallin',price:'280 $',image:solarPanelsProduct,active:true,used:false},
  {name:'Batterie LiFePO4 5 kWh',brand:'Orange Energy · B5',category:'Batteries',power:'5 kWh',detail:'48 V · LiFePO₄',price:'950 $',image:batteryProduct,active:true,used:true},
  {name:'Batterie LiFePO4 2,5 kWh',brand:'PylonTech · US2000C',category:'Batteries',power:'2,5 kWh',detail:'48 V · LiFePO₄',price:'620 $',image:batteryProduct,active:true,used:true},
  {name:'Batterie GEL 5 kWh',brand:'Victron · GEL4850',category:'Batteries',power:'5 kWh',detail:'48 V · GEL',price:'700 $',image:batteryProduct,active:false,used:false},
  {name:'Onduleur hybride 3 kVA',brand:'Deye · SUN-3K',category:'Onduleurs',power:'3 kVA',detail:'48 V · Hybride',price:'420 $',image:inverterProduct,active:true,used:true},
  {name:'Onduleur hybride 5 kVA',brand:'Growatt · SPH5000',category:'Onduleurs',power:'5 kVA',detail:'48 V · Hybride',price:'680 $',image:inverterProduct,active:true,used:true},
  {name:'Onduleur off-grid 2 kVA',brand:'Must · PV20',category:'Onduleurs',power:'2 kVA',detail:'24 V · Off-grid',price:'320 $',image:inverterProduct,active:true,used:false},
  {name:'Kit de câblage solaire',brand:'Solar Access · SC10',category:'Accessoires',power:'10 m',detail:'Câble 4 mm²',price:'45 $',image:solarCableKit,active:true,used:false}
] as const
type CatalogueProductState=Pick<CatalogueProduct,'active'|'used'>
const catalogueProductStateKey='djua-catalogue-product-state'
export const getCatalogueProducts=():CatalogueProduct[]=>{
  const states=store.get<Record<string,Partial<CatalogueProductState>>>(catalogueProductStateKey,{})
  return [...(isDemoWorkspace() ? catalogueProducts : []),...store.get<CatalogueProduct[]>('djua-catalogue-products',[])].map(product=>({...product,...states[product.name]}))
}
export const setCatalogueProductState=(name:string,changes:Partial<CatalogueProductState>)=>{
  const states=store.get<Record<string,Partial<CatalogueProductState>>>(catalogueProductStateKey,{})
  store.set(catalogueProductStateKey,{...states,[name]:{...states[name],...changes}})
}
export const catalogueCategories: CatalogueCategory[] = ['Tous','Panneaux solaires','Batteries','Onduleurs','Accessoires']
