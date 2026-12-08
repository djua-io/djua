import { readSizingFlow, sizingCustomerPath, sizingCustomerRoute, sizingElectricityPath, sizingElectricityRoute, sizingNeedsPath, sizingSitePath, sizingSiteRoute } from '../features/sizing/sizing-flow'

type BackNavigation={to:string;label:string}
export function sizingBackNavigation(pathname:string,search:string):BackNavigation{
  const sizingId=pathname.split('/')[2]||'jean'
  const flow=readSizingFlow(search)
  if(pathname==='/dimensionnements/nouveau')return {to:'/devis',label:'Retour aux devis'}
  if(pathname.includes('/dimensionnements/nouveau/immeuble/profils/'))return {to:'/dimensionnements/nouveau/immeuble',label:'Retour à l’immeuble'}
  if(pathname==='/dimensionnements/nouveau/immeuble')return {to:'/dimensionnements/nouveau',label:'Retour au choix du projet'}
  if(pathname==='/dimensionnements/nouveau/appareils'&&new URLSearchParams(search).get('scope')==='common')return {to:'/dimensionnements/nouveau/immeuble',label:'Retour à l’immeuble'}
  if(pathname==='/dimensionnements/nouveau/appareils')return {to:'/dimensionnements/nouveau',label:'Retour au choix du projet'}
  if(pathname===sizingSiteRoute)return {to:sizingNeedsPath(flow),label:flow==='building'?'Retour à l’immeuble':'Retour aux besoins'}
  if(pathname===sizingElectricityRoute)return {to:sizingSitePath(flow),label:'Retour au site d’installation'}
  if(pathname===sizingCustomerRoute)return {to:sizingElectricityPath(flow),label:'Retour au réseau électrique'}
  if(pathname==='/dimensionnements/nouveau/recommandation')return {to:sizingCustomerPath(flow),label:'Retour aux coordonnées'}
  if(pathname.endsWith('/recommandation'))return flow==='building'?{to:'/dimensionnements/nouveau/immeuble',label:'Retour à l’immeuble'}:{to:`/dimensionnements/${sizingId}/appareils`,label:'Retour aux besoins'}
  if(pathname.endsWith('/paiement'))return {to:`/dimensionnements/${sizingId}/recommandation${flow==='building'?'?flow=building':''}`,label:'Retour à la recommandation'}
  if(pathname.endsWith('/appareils'))return {to:`/dimensionnements/${sizingId}/${sizingId==='kivu'?'site':'logement'}`,label:'Retour au lieu du projet'}
  if(pathname.endsWith('/site')||pathname.endsWith('/logement'))return {to:'/dimensionnements/nouveau/client',label:'Retour aux informations client'}
  return {to:'/devis',label:'Retour aux devis'}
}
export function quoteBackNavigation(pathname:string):BackNavigation|undefined{
  const quoteId=pathname.split('/')[2]
  if(/^\/devis\/[^/]+\/edit$/.test(pathname))return {to:'/devis',label:'Retour aux devis'}
  if(/^\/devis\/[^/]+\/preview$/.test(pathname))return {to:`/devis/${quoteId}/edit`,label:'Retour à l’édition du devis'}
  if(/^\/devis\/[^/]+\/share$/.test(pathname))return {to:`/devis/${quoteId}/edit`,label:'Retour à l’édition du devis'}
  if(/^\/devis\/[^/]+$/.test(pathname))return {to:'/devis',label:'Retour aux devis'}
  return undefined
}

export function installationBackNavigation(pathname: string, search: string): BackNavigation | undefined {
  const history = pathname.match(/^(\/installations\/[^/]+\/interventions)\/[^/]+\/?$/)
  if (history) return { label: 'Retour aux interventions', to: history[1] + search }
  if (/^\/installations\/[^/]+(?:\/(?:localisation|integrite|interventions))?\/?$/.test(pathname)) {
    return { label: 'Retour au parc', to: '/installations' }
  }
}

export function kitBackNavigation(pathname: string, search: string): BackNavigation | undefined {
  if (!/^\/kits\/[^/]+\/?$/.test(pathname)) return undefined
  const current = new URLSearchParams(search)
  if (['vente', 'stock', 'versement'].includes(current.get('action') || '')) return undefined
  const shop = current.get('shop')
  const tab = current.get('tab')
  const filters = new URLSearchParams(shop ? { shop } : {})
  if (/^\/kits\/nouveau\/?$/.test(pathname) && (tab === 'stock' || tab === 'sales')) filters.set('tab', tab)
  const query = filters.toString()
  return { label: 'Retour aux kits', to: '/kits' + (query ? '?' + query : '') }
}
