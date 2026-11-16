import { useNavigate } from 'react-router-dom'
import * as I from 'lucide-react'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { Button } from '../../shared/ui'

export function AcceptedQuoteFollowup({detail}:{detail:QuoteDirectoryEntry}){
  const navigate=useNavigate();
  const summary=[
    {icon:I.CheckCircle2,label:'Décision client',value:'Accepté',detail:`${detail.client} a accepté ce devis`,tone:'green'},
    {icon:I.SolarPanel,label:'Système validé',value:detail.system||'Système enregistré',detail:'4 panneaux, batterie et onduleur hybride',tone:'orange'},
    {icon:I.CalendarClock,label:'Paiement retenu',value:detail.payment,detail:detail.monthly,tone:'blue'},
    {icon:I.MapPin,label:'Site d’installation',value:detail.city,detail:detail.address,tone:'purple'}
  ];
  return <section className="acceptedQuoteFollowup"><header><h2>Prêt pour l’installation</h2><p>Les informations essentielles pour organiser la mise en service.</p></header><div className="acceptedOperationalSummary">{summary.map(({icon:Icon,label,value,detail,tone})=><article key={label}><i className={tone}><Icon size={19}/></i><span><small>{label}</small><b>{value}</b><em>{detail}</em></span></article>)}</div><section className="acceptedConfirmation"><i><I.Check size={25}/></i><div><h2>Le devis a été accepté !</h2><p>Le client est prêt à passer à l’installation. Vous pouvez maintenant créer le dossier et planifier l’installation.</p><div><Button onClick={()=>navigate(`/mise-en-service?devis=${encodeURIComponent(detail.id)}`)}><I.FolderOpen size={18}/> Créer le dossier</Button><Button secondary onClick={()=>navigate(`/mise-en-service?devis=${encodeURIComponent(detail.id)}`)}><I.CalendarDays size={18}/> Planifier l’installation</Button></div></div></section><div className="acceptedNote"><I.ClipboardList size={19}/><span><b>Bon à savoir</b><small>Vous pouvez créer le dossier d’installation pour ce client et planifier les prochaines étapes.</small></span></div></section>
}
