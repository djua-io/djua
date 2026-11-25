import {readWorkspaceSettings} from '../settings/data'
import { readQuotesForOverview } from './quote-overview'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as I from 'lucide-react'
import { ExportMenu, FilterPopover, FilterTabs, Select, KpiCard, KpiGrid, TableEmptyState } from '../../shared/ui'
import './quote-list.css'

export function QuoteListPage({ readOnly }: { readOnly: boolean }) {
  const nav = useNavigate()
  const policy = readWorkspaceSettings()
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('Tous')
  const [clientType, setClientType] = useState('Tous')
  const filters = ['Tous', 'Brouillon', 'Finalisé', 'Partagé', 'Accepté', 'Refusé', 'Expiré']
  const quotes = readQuotesForOverview().map(quote => ({ ...quote, type: quote.type === 'Maison individuelle' ? 'Particulier' : 'Entreprise' }))
  const pending = quotes.filter(quote => ['Brouillon', 'Finalisé', 'Partagé'].includes(quote.status))
  const accepted = quotes.filter(quote => quote.status === 'Accepté')
  const followups = pending.filter(quote => quote.status === 'Partagé')
  const money = (value: number, id?: string) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: quotes.find(quote => quote.id === id)?.policy?.documents.currency || 'USD' }).format(value)
  const filterStatus=activeFilter;
  const visibleQuotes=quotes.filter(item=>(readOnly||policy.quoteStatuses.find(s=>s.status===item.status)?.visible!==false)&&`${item.id} ${item.client} ${item.phone} ${item.type}`.toLowerCase().includes(search.toLowerCase())&&(filterStatus==='Tous'||item.status===filterStatus)&&(clientType==='Tous'||item.type===clientType));
  return <section className="page workspacePage quoteListPage">
    <header className="workspaceHeading workspacePageHeader quoteListIntro"><div><h1>Devis</h1><p>{readOnly?'Consultez les propositions commerciales de votre shop.':'Suivez vos propositions commerciales et les clients à relancer.'}</p></div><div className="workspaceActions"><ExportMenu title="Liste des devis" fileName="liste-des-devis" columns={['N° devis','Type','Client','Téléphone','Montant','Paiement','Statut','Date']} rows={visibleQuotes.map(item=>[item.id,item.type,item.client,item.phone,money(item.amount,item.id),item.payment,item.status,item.date])}/>{!readOnly&&<button type="button" className="workspacePrimaryAction" onClick={()=>nav('/dimensionnements/nouveau')}><I.Plus size={17}/>Nouveau devis</button>}</div></header>
    <KpiGrid label="Indicateurs des devis">
      <KpiCard icon={I.FileText} tone="orange" label="Devis en cours" value={pending.length} description="Propositions actives"/>
      <KpiCard icon={I.Bell} tone="orange" label="À relancer" value={followups.length} description="Devis partagés"/>
      <KpiCard icon={I.CheckCircle2} tone="green" label="Acceptés" value={accepted.length} description="Devis acceptés"/>
      <KpiCard icon={I.BarChart3} tone="blue" label="Valeur en attente" value={money(pending.reduce((total, quote) => total + quote.amount / (quote.policy?.documents.exchangeRate || 1), 0))} description="Propositions actives · USD"/>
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
