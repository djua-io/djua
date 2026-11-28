import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Bell, ClipboardCheck, FileText, Gauge, LayoutDashboard, LogOut, Package, Settings, ShoppingBag, SolarPanel, Store, Users, Wrench, Calculator } from 'lucide-react'
import type { Workspace } from '../../shared/api/client'
import { Button } from '../../shared/ui'
import { Action, Field, val } from './controls'
import { api, client, Identity, required } from './session'
import { Dashboard, Records } from './overview'
import { Customers, QuoteDetail, SizeCustomer, SizingDetail, SizingList } from './sales'
import { InstallationDetail } from './operations'
import { Account, Directory, Notifications } from './directory'
import { Catalogue } from './catalogue'
import { Trade } from './trade'
import { ActivateInvitation, CustomerQuote, Organizations } from './onboarding'
import './workspace.css'

function signedInDestination(state: unknown) {
  if (!state || typeof state !== 'object' || !('next' in state)) return '/dashboard'
  const next = state.next
  return typeof next === 'string' && /^\/(?![\/\\])/.test(next) && !next.includes('\\') && !next.startsWith('/connexion')
    ? next : '/dashboard'
}

function WorkspaceApp() {
  const [identity,setIdentity]=useState<Workspace|null>(null), nav=useNavigate(), location=useLocation()
  function logout(){client.logout();setIdentity(null);nav('/connexion',{replace:true})}
  useEffect(()=>{
    const expired=()=>{setIdentity(null)}
    window.addEventListener('djua-session-expired',expired)
    return ()=>window.removeEventListener('djua-session-expired',expired)
  },[])
  useEffect(()=>{
    if(!identity) return
    const abort=new AbortController()
    const refresh=()=>{ void api.GET('/api/v1/workspace',{signal:abort.signal}).then(({data})=>{
      if(data && !abort.signal.aborted) setIdentity(data)
    }).catch(()=>{}) }
    window.addEventListener('djua-directory-updated',refresh)
    return ()=>{abort.abort();window.removeEventListener('djua-directory-updated',refresh)}
  },[identity])
  if(!identity) {
    if(location.pathname!=='/connexion')return <Navigate to="/connexion" replace state={{next:location.pathname+location.search}}/>
    return <main className="liveApp liveLogin"><section><div className="liveBrand">Djúa</div><h1>Connexion</h1><Action label="Se connecter" save={async d=>{
      await client.login(val(d,'email'),String(d.get('password')))
      try {
        setIdentity(required((await api.GET('/api/v1/workspace')).data))
      } catch (error) {
        client.logout()
        throw error
      }
    }}><Field label="Adresse e-mail" name="email" type="email" autoComplete="username"/><Field label="Mot de passe" name="password" type="password" autoComplete="current-password"/></Action></section></main>
  }
  if(identity.user?.role==='PLATFORM_ADMIN'){
    return location.pathname==='/organisations'
      ? <Identity.Provider value={identity}><Organizations logout={logout}/></Identity.Provider>
      : <Navigate replace to="/organisations"/>
  }
  const can=(key:string)=>identity.permissions?.includes(key)
  const modules=[
    {path:'/dashboard',name:'Tableau de bord',icon:LayoutDashboard,element:<Dashboard/>},
    {path:'/clients',name:'Clients',icon:Users,visible:can('customers.read')===true,element:<Customers/>},
    {path:'/dimensionnements',name:'Dimensionnements',icon:Calculator,visible:can('sizing.create')===true,element:<SizingList/>},
    {path:'/devis',name:'Devis',icon:FileText,visible:can('quotes.read')===true,element:<Records module="devis"/>},
    {path:'/mise-en-service',name:'Mise en service',icon:ClipboardCheck,element:<Records module="mise-en-service"/>},
    {path:'/installations',name:'Parc solaire',icon:SolarPanel,element:<Records module="installations"/>},
    {path:'/interventions',name:'Interventions',icon:Wrench,element:<Records module="interventions"/>},
    {path:'/produits',name:'Catalogue',icon:ShoppingBag,visible:can('catalog.read')===true,element:<Catalogue/>},
    {path:'/kits',name:'Ventes de kits',icon:Package,visible:can('catalog.read')===true&&identity.features?.kitTrade===true,element:<Trade/>},
    {path:'/rapports',name:'Rapports',icon:Gauge,element:<Dashboard reports/>},
    {path:'/shops',name:'Shops et équipe',icon:Store,visible:can('directory.read')===true,element:<Directory/>},
    {path:'/notifications',name:'Notifications',icon:Bell,element:<Notifications/>},
    {path:'/parametres',name:'Mon compte',icon:Settings,element:<Account logout={logout}/>},
  ].filter(x=>x.visible!==false)
  return <Identity.Provider value={identity}><div className="liveApp liveGrid" key={identity.user?.id}><aside className="liveRail"><div className="liveBrand">Djúa</div><nav aria-label="Navigation principale">{modules.map(m=><NavLink key={m.path} to={m.path}><m.icon size={18}/>{m.name}</NavLink>)}</nav></aside>
    <main><header className="liveTop"><span>{identity.user?.name}</span><Button secondary onClick={logout}><LogOut size={16}/>Déconnexion</Button></header><div className="liveBody"><Routes>
    {modules.map(m=><Route key={m.path} path={m.path} element={m.element}/>)}
    {can('sizing.create')&&<><Route path="/dimensionnements/nouveau" element={<SizeCustomer/>}/><Route path="/dimensionnements/:id" element={<SizingDetail/>}/></>}
    {can('quotes.read')&&<Route path="/devis/:id" element={<QuoteDetail/>}/>}<Route path="/installations/:id" element={<InstallationDetail/>}/>
    <Route path="/" element={<Navigate replace to="/dashboard"/>}/><Route path="/connexion" element={<Navigate replace to={signedInDestination(location.state)}/>}/>
    <Route path="*" element={<><h1>Page indisponible</h1><Link to="/dashboard">Retour au tableau de bord</Link></>}/></Routes></div></main></div></Identity.Provider>
}
export default function ConnectedApp(){
  return <BrowserRouter basename={import.meta.env.BASE_URL}><Routes>
    <Route path="/invitation" element={<ActivateInvitation/>}/>
    <Route path="/devis-client" element={<CustomerQuote/>}/>
    <Route path="*" element={<WorkspaceApp/>}/>
  </Routes></BrowserRouter>
}
