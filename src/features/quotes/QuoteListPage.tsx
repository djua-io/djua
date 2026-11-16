import {readWorkspaceSettings} from '../settings/data'
import { readConfiguredQuotes, effectiveQuote } from './configured-quotes'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as I from 'lucide-react'
import { plans } from '../../domain/financing'
import type { QuoteStatus } from '../../domain/quotes'
import { ExportMenu, FilterPopover, FilterTabs, Select, KpiCard, KpiGrid, TableEmptyState } from '../../shared/ui'
import { quoteRecords } from './quote-records'
import './quote-list.css'

type QuoteListPageProps = {
  quote: { status: QuoteStatus; payment: 'cash' | 'plan'; plan: number }
  readOnly: boolean
}

export function QuoteListPage({quote,readOnly}:QuoteListPageProps){
  const nav=useNavigate();
  const policy=readWorkspaceSettings(),configured=readConfiguredQuotes();
  const [search,setSearch]=useState('');
  const [activeFilter,setActiveFilter]=useState('Tous');
  const [clientType,setClientType]=useState('Tous');
  const total=quote.payment==='plan'?(plans.find(plan=>plan.months===quote.plan)?.total ?? 3480):3480;
  const filters=['Tous','Brouillon','Finalisé','Partagé','Accepté','Refusé','Expiré'];
  const quotes=[...configured.map(q=>effectiveQuote(q)).filter(q=>!q.archived).map(q=>({...q,type:q.type==='Maison individuelle'?'Particulier':'Entreprise'})),
    {id:'OE-2026-00847',date:'28 août 2026',client:'Jean Kabeya',type:'Particulier',amount:total,payment:'24 mois',monthly:'145 $/mois',status:quote.status==='Brouillon'?'Partagé':quote.status,action:'Relancer aujourd’hui',actionCopy:'Sans réponse depuis 4 jours',tone:'urgent'},
    {id:'OE-2026-00851',date:'29 août 2026',client:'Kivu Market SARL',type:'Entreprise',amount:8750,payment:'Comptant',monthly:'',status:'Partagé',action:'Relance e-mail prévue',actionCopy:'',tone:''},
    {id:'OE-2026-00852',date:'30 août 2026',client:'Sarah Ilunga',type:'Particulier',amount:2150,payment:'Comptant',monthly:'',status:'Brouillon',action:'Terminer le devis',actionCopy:'',tone:''},
    {id:'OE-2026-00839',date:'25 août 2026',client:'Martin Paluku',type:'Particulier',amount:4200,payment:'24 mois',monthly:'175 $/mois',status:'Accepté',action:'Créer le dossier',actionCopy:'Passer à l’installation',tone:'urgent'},
    {id:'OE-2026-00838',date:'22 août 2026',client:'Clinique Bondeko',type:'Entreprise',amount:6300,payment:'24 mois',monthly:'263 $/mois',status:'Finalisé',action:'Envoyer au client',actionCopy:'',tone:''},
    {id:'OE-2026-00833',date:'21 août 2026',client:'Patrick Mbuyi',type:'Particulier',amount:5600,payment:'Comptant',monthly:'',status:'Refusé',action:'Archiver le devis',actionCopy:'Refus confirmé le 21 août',tone:''},
    {id:'OE-2026-00824',date:'18 août 2026',client:'École Horizon',type:'Établissement',amount:3900,payment:'24 mois',monthly:'163 $/mois',status:'Expiré',action:'Renouveler le devis',actionCopy:'Validité expirée le 18 août',tone:''}
    ,...Object.values(quoteRecords).filter(item=>item.id.startsWith('OE-2026-011')).map(item=>({...item,monthly:item.monthly||'',type:item.type==='Maison individuelle'?'Particulier':'Entreprise'}))
  ].map(item=>({...item,type:item.type==='Particulier'?'Particulier':'Entreprise',phone:quoteRecords[item.id]?.phone || ('phone' in item ? String(item.phone) : '')}));
  const filterStatus=activeFilter;
  const visibleQuotes=quotes.filter(item=>(readOnly||policy.quoteStatuses.find(s=>s.status===item.status)?.visible!==false)&&`${item.id} ${item.client} ${item.phone} ${item.type}`.toLowerCase().includes(search.toLowerCase())&&(filterStatus==='Tous'||item.status===filterStatus)&&(clientType==='Tous'||item.type===clientType));
  const money=(value:number,id?:string)=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:configured.find(q=>q.id===id)?.policy?.documents.currency||'USD'}).format(value);
  return <section className="page workspacePage quoteListPage">
    <header className="workspaceHeading workspacePageHeader quoteListIntro"><div><h1>Devis</h1><p>{readOnly?'Consultez les propositions commerciales de votre shop.':'Suivez vos propositions commerciales et les clients à relancer.'}</p></div><div className="workspaceActions"><ExportMenu title="Liste des devis" fileName="liste-des-devis" columns={['N° devis','Type','Client','Téléphone','Montant','Paiement','Statut','Date']} rows={visibleQuotes.map(item=>[item.id,item.type,item.client,item.phone,money(item.amount,item.id),item.payment,item.status,item.date])}/>{!readOnly&&<button type="button" className="workspacePrimaryAction" onClick={()=>nav('/dimensionnements/nouveau')}><I.Plus size={17}/>Nouveau devis</button>}</div></header>
    <KpiGrid label="Indicateurs des devis">
      <KpiCard icon={I.FileText} tone="orange" label="Devis en cours" value="24" description="Propositions actives" trend={{value:'+12%',direction:'up',tone:'positive'}}/>
      <KpiCard icon={I.Bell} tone="orange" label="À relancer" value="6" description="2 relances prévues aujourd’hui" trend={{value:'+33%',direction:'up',tone:'negative'}}/>
      <KpiCard icon={I.CheckCircle2} tone="green" label="Acceptés" value="8" description="Taux d’acceptation 33 %" trend={{value:'+14%',direction:'up',tone:'positive'}}/>
      <KpiCard icon={I.BarChart3} tone="blue" label="Valeur en attente" value="18 450 $" description="24 opportunités" trend={{value:'+27%',direction:'up',tone:'positive'}}/>
    </KpiGrid>
    <section className="allQuotesPanel">
      <div className="allQuotesTop"><h2>Tous les devis</h2><div><FilterPopover title="Filtrer les devis" value={{ status: activeFilter, clientType }} defaults={{ status: 'Tous', clientType: 'Tous' }} onApply={draft => { setActiveFilter(draft.status); setClientType(draft.clientType) }} activeCount={Number(activeFilter !== 'Tous') + Number(clientType !== 'Tous')}>
        {(draft, setDraft) => <><label>Statut<Select value={draft.status} onChange={event => setDraft(current => ({ ...current, status: event.target.value }))}>{filters.map(status => <option key={status}>{status}</option>)}</Select></label><label>Type de client<Select value={draft.clientType} onChange={event => setDraft(current => ({ ...current, clientType: event.target.value }))}><option>Tous</option><option>Particulier</option><option>Entreprise</option></Select></label></>}
      </FilterPopover><label className="quoteSearch"><I.Search size={17}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Rechercher un devis, client, numéro…"/></label></div></div>
      <FilterTabs label="Statut des devis" value={activeFilter} onChange={setActiveFilter} options={filters.map(filter=>({value:filter,label:filter,count:filter==='Tous'?quotes.length:quotes.filter(item=>item.status===filter).length}))}/>
      <div className="quoteDataTable"><div className="quoteDataHeader"><span><input aria-label="Sélectionner tous les devis" type="checkbox"/></span><span>Devis</span><span>Client</span><span>Montant</span><span>Statut</span><span>Prochaine action</span></div>{visibleQuotes.map(item=><div className="quoteDataRow" role="link" tabIndex={0} key={item.id} onClick={()=>nav('/devis/'+encodeURIComponent(item.id))} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();nav('/devis/'+encodeURIComponent(item.id))}}}><span onClick={event=>event.stopPropagation()}><input aria-label={`Sélectionner ${item.id}`} type="checkbox"/></span><span><b>{item.id}</b><small>{item.type}</small></span><span><b>{item.client}</b><small>{item.phone}</small></span><strong>{money(item.amount,item.id)}</strong><span><em className={'quoteStatus '+item.status.toLowerCase()}>{item.status}</em></span><span className={item.tone}><b>{item.action}</b><small>{item.actionCopy}</small></span></div>)}</div>
      {visibleQuotes.length===0&&<TableEmptyState icon={I.FileText} title="Aucun devis trouvé" description="Modifiez les filtres ou recherchez un autre client ou numéro de devis." onReset={()=>{setSearch('');setActiveFilter('Tous');setClientType('Tous')}}/>}
      <footer><small>Affichage de {visibleQuotes.length} devis sur {quotes.length}</small><div className="pagination"><button type="button" disabled aria-label="Page précédente"><I.ChevronLeft size={17}/></button><button type="button" className="active" aria-current="page">1</button><button type="button" disabled aria-label="Page suivante"><I.ChevronRight size={17}/></button></div></footer>
    </section>
  </section>
}
