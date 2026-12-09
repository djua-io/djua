import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { CalendarDays, Eye, FilePenLine, UserRound } from 'lucide-react'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import * as I from 'lucide-react'
import { Badge, Button } from '../../shared/ui'
import { DraftQuoteFollowup } from './DraftQuoteFollowup'
import { QuoteContactFollowup } from './QuoteContactFollowup'
import { QuoteDecisionFollowup } from './QuoteDecisionFollowup'
import { QuoteDetails } from './QuoteDetails'
import { QuoteDetailSidebarCards } from './QuoteDetailSidebarCards'
import { readDemoQuoteDetails, recordDemoQuoteActivity, recordDemoQuoteDecision, type CustomerQuoteDecision } from './demo-quotes'
import { quoteRecords } from './quote-records'

const quoteTabs = ['Suivi du devis', 'Détails du devis'] as const

export function DemoQuotePage({ id, readOnly }: { id: string; readOnly: boolean }) {
  const [quote, setQuote] = useState(() => readDemoQuoteDetails().find(quote => quote.id === id))
  const [tab, setTab] = useState<typeof quoteTabs[number]>('Suivi du devis')
  const [error, setError] = useState('')
  if (!quote) return <Navigate to="/devis" replace />

  const closedFixture = quote.status === 'Expiré' || (quote.status === 'Refusé' && quoteRecords[id]?.status === 'Refusé')

  const recordDecision = (decision: CustomerQuoteDecision) => {
    if (readOnly) return
    try {
      setQuote(recordDemoQuoteDecision(quote.id, decision))
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.')
    }
  }

  return <section className="quoteDetailPage">
    <div className="quoteDetailWorkspace">
      <div className="quoteDetailMain">
        <div className="quoteDetailTitle">
          <h1>Devis {quote.id} <Badge text={quote.status} /></h1>
          <p>Créé par {quote.salesRepresentative || 'Chris M.'}　•　{quote.date} à 11:40</p>
        </div>
        <DemoQuoteMeta quote={quote} />
        <div className="detailTabs">
          {quoteTabs.map(item => <button type="button" key={item} onClick={() => setTab(item)} className={tab === item ? 'active' : ''}>{item}</button>)}
        </div>
        {error && <p role="alert" className="configurationError">{error}</p>}
        {tab === 'Détails du devis' ? <QuoteDetails quote={quote} reference={quote.id} client={quote.client} />
          : quote.status === 'Brouillon' ? <DraftQuoteFollowup detail={quote} onReview={() => setTab('Détails du devis')} />
          : closedFixture ? <ClosedQuoteFollowup detail={quote} />
          : <QuoteDecisionFollowup quote={quote} readOnly={readOnly} onDecision={recordDecision} />}
        {tab === 'Suivi du devis' && quote.status === 'Finalisé' && !readOnly &&
          <QuoteContactFollowup detail={quote} onActivity={activity => recordDemoQuoteActivity(quote.id, activity)} />}
      </div>
      <aside className="quoteDetailRail">
        {readOnly ? <section className="quoteReadOnlyNotice compact"><Eye size={20} /><span><h2>Consultation seule</h2><p>Vous pouvez consulter ce devis de démonstration et créer vos propres devis dans votre shop.</p></span></section>
          : quote.status === 'Brouillon' ? <DraftQuoteStatus />
          : closedFixture ? <ClosedQuoteStatus detail={quote} /> : null}
        <QuoteDetailSidebarCards quote={quote} />
      </aside>
    </div>
  </section>
}

function DemoQuoteMeta({ quote }: { quote: QuoteDirectoryEntry }) {
  return <section className="detailMetaCard">
    <div className="detailClient"><i><UserRound size={25} /></i><span><b>{quote.client}</b><small>{quote.type}<br />{quote.city}</small></span></div>
    <div><i><CalendarDays size={22} /></i><span><small>Date du devis</small><b>{quote.date}</b></span></div>
    <div><i><CalendarDays size={22} /></i><span><small>Validité du devis</small><b>{quote.validUntil || '28 sept. 2026'} (30 jours)</b></span></div>
    <div className="detailAmount"><span><small>Montant total</small><b>{quote.amount.toLocaleString('fr-FR')} $</b><em>{quote.payment} · {quote.monthly}</em></span></div>
  </section>
}

function DraftQuoteStatus() {
  return <section className="draftQuoteStatus"><i><FilePenLine size={22} /></i><div><h2>Brouillon en cours</h2><p>Dernière étape enregistrée</p><b>Finaliser le devis</b><small>Les informations client et le site sont déjà renseignés.</small></div></section>
}

function ClosedQuoteFollowup({detail}:{detail:QuoteDirectoryEntry}){
  const refused=detail.status==='Refusé';
  const entries=refused?[
    {icon:I.XCircle,label:'Décision du client',value:'Devis refusé',detail:'Retour reçu le 21 août 2026',tone:'red'},
    {icon:I.MessageSquareMore,label:'Motif communiqué',value:'Budget à revoir',detail:'Le client souhaite reporter son projet',tone:'orange'},
    {icon:I.CalendarClock,label:'Relance suggérée',value:'Dans 30 jours',detail:'Reprendre contact avec une proposition adaptée',tone:'blue'}
  ]:[
    {icon:I.Hourglass,label:'Validité du devis',value:'Expirée',detail:'La période de 30 jours est terminée',tone:'grey'},
    {icon:I.CalendarX2,label:'Date d’expiration',value:'18 août 2026',detail:'Le prix et la disponibilité doivent être confirmés',tone:'orange'},
    {icon:I.RefreshCw,label:'Action suggérée',value:'Mettre à jour le devis',detail:'Recalculer les équipements et conditions actuelles',tone:'blue'}
  ];
  return <section className={'closedQuoteFollowup '+(refused?'refused':'expired')}><header><i>{refused?<I.XCircle size={23}/>:<I.Hourglass size={23}/>}</i><span><h2>{refused?'Devis refusé':'Devis expiré'}</h2><p>{refused?'Cette proposition n’a pas été retenue par le client.':'Cette proposition n’est plus valide et doit être actualisée.'}</p></span></header><div className="closedQuoteSummary">{entries.map(({icon:Icon,label,value,detail:entryDetail,tone})=><article key={label}><i className={tone}><Icon size={19}/></i><span><small>{label}</small><b>{value}</b><em>{entryDetail}</em></span></article>)}</div><section className="closedQuoteNext"><i>{refused?<I.MessageCircle size={21}/>:<I.RefreshCw size={21}/>}</i><div><h2>{refused?'Garder le lien avec le client':'Renouveler la proposition'}</h2><p>{refused?'Vous pourrez reprendre contact lorsque le budget du client sera disponible.':'Mettez à jour le système et les prix avant d’envoyer une nouvelle version.'}</p><Button secondary>{refused?'Planifier une relance':'Mettre à jour le devis'} <I.ArrowRight size={17}/></Button></div></section></section>
}
function ClosedQuoteStatus({detail}:{detail:QuoteDirectoryEntry}){
  const refused=detail.status==='Refusé';
  return <section className={'closedQuoteStatus '+(refused?'refused':'expired')}><i>{refused?<I.XCircle size={22}/>:<I.Hourglass size={22}/>}</i><div><h2>{refused?'Devis refusé':'Devis expiré'}</h2><p>{refused?'Le client a décliné cette proposition.':'La validité de cette proposition est terminée.'}</p><b>{refused?'Relance suggérée dans 30 jours':'Mise à jour nécessaire'}</b></div></section>
}
