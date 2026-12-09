import {readWorkspaceSettings} from '../settings/data'
import { useOrganizationFilters } from '../access/operational-filters'
import { operationalDateKey } from '../../domain/operational-filters'
import { quoteDateKey } from '../../domain/reports'
import { canStartQuote, quoteShop } from './quote-access'
import { workspaceActor } from '../access/workspace'
import { readQuotesForOverview } from './quote-overview'
import { QuoteKpis } from './QuoteKpis'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as I from 'lucide-react'
import { activatableRow, ExportMenu, FilterPopover, FilterTabs, PhoneLink, Select, TableEmptyState } from '../../shared/ui'
import './quote-list.css'

export function QuoteListPage() {
  const nav = useNavigate()
  const policy = readWorkspaceSettings()
  const technician = workspaceActor()?.role === 'technician'
  const scope = useOrganizationFilters(policy, 'Période basée sur la date de création du devis.')
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('Tous')
  const [clientType, setClientType] = useState('Tous')
  const [reviewFilter, setReviewFilter] = useState('Tous')
  const filters = ['Tous', 'Brouillon', 'Finalisé', 'Partagé', 'Accepté', 'Refusé', 'Expiré']
  const quotes = scope.apply(readQuotesForOverview(), quoteShop, (quote, timezone) => operationalDateKey(quote.createdAt, timezone) || quoteDateKey(quote.date))
    .map(quote => ({ ...quote, type: quote.type === 'Maison individuelle' ? 'Particulier' : 'Entreprise' }))
  const money = (value: number, id?: string) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: quotes.find(quote => quote.id === id)?.policy?.documents.currency || 'USD' }).format(value)
  const filterStatus=activeFilter;
  const visibleQuotes=quotes.filter(item=>(technician||policy.quoteStatuses.find(s=>s.status===item.status)?.visible!==false)&&`${item.id} ${item.client} ${item.phone} ${item.type}`.toLowerCase().includes(search.toLowerCase())&&(filterStatus==='Tous'||item.status===filterStatus)&&(clientType==='Tous'||item.type===clientType)&&(reviewFilter==='Tous'||(item.status==='Brouillon' && item.technicalReview?.state===reviewFilter)));
  return <section className="page workspacePage quoteListPage">
    <header className="workspaceHeading workspacePageHeader quoteListIntro"><div><h1>Devis</h1><p>{technician?'Préparez vos devis et traitez les revues techniques de vos shops.':'Suivez vos propositions commerciales et les clients à relancer.'}</p></div><div className="workspaceActions"><ExportMenu title="Liste des devis" fileName="liste-des-devis" columns={['N° devis','Type','Client','Téléphone','Montant','Paiement','Statut','Date']} rows={visibleQuotes.map(item=>[item.id,item.type,item.client,item.phone,money(item.amount,item.id),item.payment,item.status,item.date])}/>{canStartQuote()&&<button type="button" className="workspacePrimaryAction" onClick={()=>nav('/dimensionnements/nouveau')}><I.Plus size={17}/>Nouveau devis</button>}</div></header>
    {scope.controls}
    <QuoteKpis quotes={quotes} />
    <section className="allQuotesPanel">
      <div className="allQuotesTop"><h2>Tous les devis</h2><div><FilterPopover title="Filtrer les devis" value={{ status: activeFilter, clientType, review: reviewFilter }} defaults={{ status: 'Tous', clientType: 'Tous', review: 'Tous' }} onApply={draft => { setActiveFilter(draft.status); setClientType(draft.clientType); setReviewFilter(draft.review) }} activeCount={Number(activeFilter !== 'Tous') + Number(clientType !== 'Tous') + Number(reviewFilter !== 'Tous')}>
        {(draft, setDraft) => <><label>Statut<Select value={draft.status} onChange={event => setDraft(current => ({ ...current, status: event.target.value }))}>{filters.map(status => <option key={status}>{status}</option>)}</Select></label><label>Type de client<Select value={draft.clientType} onChange={event => setDraft(current => ({ ...current, clientType: event.target.value }))}><option>Tous</option><option>Particulier</option><option>Entreprise</option></Select></label><label>Revue technique<Select value={draft.review} onChange={event => setDraft(current => ({ ...current, review: event.target.value }))}><option value="Tous">Tous</option><option value="pending">En attente d’un technicien</option><option value="changes">Corrections demandées</option><option value="approved">Validée</option></Select></label></>}
      </FilterPopover><label className="quoteSearch"><I.Search size={17}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Rechercher un devis, client, numéro…"/></label></div></div>
      <FilterTabs label="Statut des devis" value={activeFilter} onChange={setActiveFilter} options={filters.map(filter=>({value:filter,label:filter,count:filter==='Tous'?quotes.length:quotes.filter(item=>item.status===filter).length}))}/>
      <div className="quoteDataTable"><div className="quoteDataHeader"><span><input aria-label="Sélectionner tous les devis" type="checkbox"/></span><span>Devis</span><span>Client</span><span>Montant</span><span>Statut</span><span>Prochaine action</span></div>{visibleQuotes.map(item=><div className="quoteDataRow" role="group" aria-label={`Ouvrir ${item.id} · ${item.client}`} key={item.id} {...activatableRow(() => nav('/devis/' + encodeURIComponent(item.id)))}><span data-row-control><input aria-label={`Sélectionner ${item.id}`} type="checkbox"/></span><span><Link className="quoteRowLink" to={'/devis/' + encodeURIComponent(item.id)}><b>{item.id}</b></Link><small>{item.type}</small></span><span><b>{item.client}</b>{item.phone && <small><PhoneLink phone={item.phone} /></small>}</span><strong>{money(item.amount,item.id)}</strong><span><em className={'quoteStatus '+item.status.toLowerCase()}>{item.status}</em></span><span className={item.tone}><b>{item.action}</b><small>{item.actionCopy}</small></span></div>)}</div>
      {visibleQuotes.length===0&&<TableEmptyState icon={I.FileText} title="Aucun devis trouvé" description="Modifiez les filtres ou recherchez un autre client ou numéro de devis." onReset={()=>{setSearch('');setActiveFilter('Tous');setClientType('Tous');setReviewFilter('Tous');scope.reset()}}/>}
      <footer><small>Affichage de {visibleQuotes.length} devis sur {quotes.length}</small><div className="pagination"><button type="button" disabled aria-label="Page précédente"><I.ChevronLeft size={17}/></button><button type="button" className="active" aria-current="page">1</button><button type="button" disabled aria-label="Page suivante"><I.ChevronRight size={17}/></button></div></footer>
    </section>
  </section>
}
