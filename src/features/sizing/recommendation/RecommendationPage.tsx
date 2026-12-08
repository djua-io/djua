import {useState} from 'react'
import {useLocation,useNavigate,useParams} from 'react-router-dom'
import * as I from 'lucide-react'
import {sizing,type Appliance} from '../../../domain/sizing'
import {sizingDraftStorage as store} from '../../../features/access/workspace'
import {Button} from '../../../shared/ui'
import {useWorkspaceSettings} from '../../settings/preferences'
import {SizingCustomerSummary} from '../customer-details/SizingCustomerSummary'
import {SIZING_CUSTOMER_CONTEXT_KEY} from '../customer-details/SizingCustomerDetailsPage'
import {sizingCustomerName,type SizingCustomerContext} from '../../../domain/sizing-customer'
import {SizingSiteSummary} from '../installation-site/SizingSiteSummary'
import {readSizingSite} from '../installation-site/sizing-site-draft'
import {readSizingFlow} from '../sizing-flow'
import solarPanelsProduct from '../../../assets/solar-panels-product.png'
import batteryProduct from '../../../assets/battery-product.png'
import inverterProduct from '../../../assets/inverter-product.png'
export function RecommendationPage({project}: {project: {company:boolean;customerName:string;locationName:string;city:string}}){
  const nav=useNavigate();
  const {search}=useLocation();
  const {id}=useParams();
  const flow=readSizingFlow(search);
  const buildingFlow=flow==='building';
  const flowQuery=buildingFlow?'?flow=building':'';
  const [items]=useState(()=>store.get<Appliance[]>('djua-items',[]));
  const policy=useWorkspaceSettings();
  const s=sizing(items);
  const customerContext=id==='nouveau'?store.get<SizingCustomerContext|null>(SIZING_CUSTOMER_CONTEXT_KEY,null):null;
  const installationSite=id==='nouveau'?readSizingSite(flow):null;
  const [configuration,setConfiguration]=useState('solar-only');
  const [showCalculation,setShowCalculation]=useState(false);
  const applianceCount=items.reduce((count,item)=>count+item.quantity,0);
  const dailyKwh=(s.daily/1000).toFixed(2);
  const peakKw=(s.peak/1000).toFixed(2);
  const demandDaily=Math.max(s.daily/1000,.8);
  const demandPeak=Math.max(s.peak/1000,.6);
  const roundTo=(value:number,step:number)=>Math.ceil(value/step)*step;
  const number=(value:number)=>value.toLocaleString('fr-FR',{maximumFractionDigits:1}).replace(/\u202f/g,' ');
  const sourceModes=[
    {id:'grid-first',icon:I.Plug,title:'Solaire complémentaire',subtitle:'Le réseau est la source principale.',solarShare:35,backupDays:.25,gridRole:'Source principale',gridCopy:'Le solaire réduit la facture en journée.',inverterFactor:.8},
    {id:'solar-only',icon:I.SunMedium,title:'Solaire autonome',subtitle:'Le solaire est votre seule source d’énergie.',solarShare:100,backupDays:1,gridRole:'Hors réseau',gridCopy:'Toute l’énergie est produite et stockée sur place.',inverterFactor:1.2},
    ...(policy.quotes.upgrades?[{id:'solar-plus',icon:I.BatteryCharging,title:'Autonomie renforcée',subtitle:'Une réserve supérieure pour les usages essentiels.',solarShare:100,backupDays:1.5,gridRole:'Hors réseau',gridCopy:'Une réserve de stockage supérieure pour les usages essentiels.',inverterFactor:1.2}]:[])
  ];
  const configurations=sourceModes.map(mode=>{
    const solarEnergy=demandDaily*(1+policy.sizing.safetyMargin/100)*(mode.solarShare/100);
    const panelQuantity=Math.max(1,Math.ceil(solarEnergy/(policy.sizing.panelWatts/1000*policy.sizing.solarHours*policy.sizing.performanceRatio/100)));
    const solarKw=panelQuantity*policy.sizing.panelWatts/1000;
    const batteryCapacity=roundTo(Math.max(1,demandDaily*mode.backupDays*policy.sizing.autonomyDays/(policy.sizing.batteryUsable/100)),.5);
    const inverterKva=roundTo(Math.max(1.5,demandPeak*(1+policy.sizing.inverterMargin/100)*mode.inverterFactor),.5);
    const dailyProduction=solarKw*policy.sizing.solarHours*policy.sizing.performanceRatio/100;
    const panelCost=panelQuantity*320;
    const batteryCost=Math.ceil(batteryCapacity/5)*950;
    const inverterCost=inverterKva<=2?420:inverterKva<=3?600:780;
    const priceNumber=panelCost+batteryCost+inverterCost+250;
    const autonomyLabel=mode.backupDays<1?`≈ ${Math.round(mode.backupDays*policy.sizing.autonomyDays*24)} h`:`≈ ${number(mode.backupDays*policy.sizing.autonomyDays)} jour${mode.backupDays>1?'s':''}`;
    return {...mode,solar:`${number(solarKw)} kWc`,battery:`${number(batteryCapacity)} kWh`,inverter:`${number(inverterKva)} kVA`,autonomy:`Réserve ${autonomyLabel}`,target:autonomyLabel,priceNumber,price:`${number(priceNumber)} $`,production:`≈ ${number(dailyProduction)} kWh / jour`,energy:`${number(solarEnergy)} kWh / jour`,panels:{value:`${panelQuantity} × ${policy.sizing.panelWatts} W`,details:`Couvre environ ${mode.solarShare} % de vos besoins`,tag:'Monocristallin'},storage:{value:`${number(batteryCapacity)} kWh LiFePO₄`,details:`Réserve utile pour ${autonomyLabel.replace('≈ ','')}`,tag:'48 V'},converter:{value:`${number(inverterKva)} kVA / 48 V`,details:'Protège vos appareils et gère les sources',tag:mode.gridRole}};
  });
  const selectedConfiguration=configurations.find(option=>option.id===configuration)??configurations[1];
  const equipment=[
    {icon:I.SunMedium, title:'Panneaux solaires', image:solarPanelsProduct, alt:'Panneaux solaires', tone:'sun', ...selectedConfiguration.panels},
    {icon:I.BatteryCharging, title:'Batterie', image:batteryProduct, alt:'Batterie solaire', tone:'battery', ...selectedConfiguration.storage},
    {icon:I.Activity, title:'Onduleur', image:inverterProduct, alt:'Onduleur solaire', tone:'inverter', ...selectedConfiguration.converter}
  ];
  const metrics=[
    {icon:I.Zap, title:'Production solaire estimée', value:selectedConfiguration.production, copy:'En moyenne annuelle', tone:'orange'},
    {icon:I.SunMedium, title:'Part solaire', value:`${selectedConfiguration.solarShare} %`, copy:'De vos besoins quotidiens', tone:'green'},
    {icon:I.BatteryCharging, title:'Réserve batterie', value:selectedConfiguration.target, copy:'En cas de coupure ou de faible soleil', tone:'green'},
    {icon:I.Plug, title:'Rôle du réseau', value:selectedConfiguration.gridRole, copy:selectedConfiguration.gridCopy, tone:'slate'}
  ];
  const title=customerContext?sizingCustomerName(customerContext):project.company?project.customerName:project.locationName;
  return <section className="page recommendationPage">
    <div className="recommendationHeading">
      <div><h1>Proposition de système solaire <span className="recommendationBadge">Préparée par Djúa</span></h1><p>Une base de discussion avec {title}, selon {applianceCount} appareils et {dailyKwh} kWh/jour{customerContext?.locationLabel ? ` · ${customerContext.locationLabel}` : project.city ? ` à ${project.city}` : ''}.</p></div>
    </div>
    <div className="recommendationLayout">
      <div className="recommendationMain">
        <section className="recommendationCard configurationCard">
          <h2>Choisissez l’option à présenter au client</h2>
          <div className="configurationOptions">{configurations.map(({id:optionId,icon:Icon,title:optionTitle,subtitle,solar,battery,inverter,autonomy})=><button type="button" key={optionId} onClick={()=>setConfiguration(optionId)} className={'configurationOption '+(configuration===optionId?'selected':'')}>
            <span className="configurationTop"><i><Icon size={18}/></i><b>{optionTitle}</b></span>{configuration===optionId&&<I.CheckCircle2 className="configurationCheck" size={20}/>}<small>{subtitle}</small><strong><span>{solar}</span><span>{battery}</span><span>{inverter}</span></strong><em>{autonomy}</em>
          </button>)}</div>
        </section>
        <section className="recommendationCard compositionCard">
          <h2>Le système proposé</h2>
          <div className="compositionGrid">{equipment.map(({icon:Icon,title:equipmentTitle,image,alt,value,details,tag,tone})=><div key={equipmentTitle} className="equipmentCard">
            <span className={'equipmentIcon '+tone}><Icon size={22}/></span><b>{equipmentTitle}</b><div className="equipmentProduct"><span className={'equipmentSketch '+tone}><img src={image} alt={alt}/></span><span><strong>{value}</strong><small>{details}</small><em>{tag}</em></span></div>
          </div>)}</div>
        </section>
        <section className="systemMetrics">{metrics.map(({icon:Icon,title:metricTitle,value,copy,tone})=><div key={metricTitle}><i className={tone}><Icon size={27}/></i><span><small>{metricTitle}</small><strong>{value}</strong><em>{copy}</em></span></div>)}</section>
        <section className={'recommendationCard detailsCard '+(showCalculation?'isOpen':'')}>
          <button type="button" className="detailsToggle" onClick={()=>setShowCalculation(!showCalculation)}><span>Comment l’expliquer au client ?</span><span>{showCalculation?'Masquer les éléments':'Voir les éléments de calcul'}<I.ChevronDown size={17}/></span></button>
          {showCalculation&&<div className="detailsContent"><div className="calculationSummary"><h3>Résumé du calcul</h3><dl><div><dt>Consommation quotidienne (client)</dt><dd>{dailyKwh} kWh</dd></div><div><dt>Part couverte par le solaire</dt><dd>{selectedConfiguration.solarShare} %</dd></div><div><dt>Rôle du réseau électrique</dt><dd>{selectedConfiguration.gridRole}</dd></div><div><dt>Pertes et marge de sécurité</dt><dd>+ {policy.sizing.safetyMargin} %</dd></div><div><dt>Énergie solaire à produire</dt><dd>{selectedConfiguration.energy}</dd></div><div><dt>Irradiation solaire utilisée (PSH)</dt><dd>{policy.sizing.solarHours} h / jour</dd></div><div><dt>Puissance solaire proposée</dt><dd>{selectedConfiguration.solar}</dd></div></dl></div></div>}
        </section>
        <footer className="recommendationQuoteActions"><Button secondary><I.Bookmark size={16}/> Enregistrer comme brouillon</Button><Button onClick={()=>{store.set('djua-recommendation',{system:selectedConfiguration.solar+' · '+selectedConfiguration.battery+' · '+selectedConfiguration.inverter,basePrice:selectedConfiguration.priceNumber,panelCount:Number(selectedConfiguration.panels.value.split(' ')[0]),panelWatts:policy.sizing.panelWatts,batteryKwh:Number(selectedConfiguration.battery.split(' ')[0].replace(',','.')),inverterKva:Number(selectedConfiguration.inverter.split(' ')[0].replace(',','.'))});nav(`/dimensionnements/${id||'jean'}/paiement${flowQuery}`)}}>Passer aux options de paiement <I.ArrowRight size={18}/></Button></footer>
      </div>
      <aside className="recommendationRail">
        <section className="railCard energySummary"><div className="railTitle"><h2>Besoins retenus</h2><button onClick={()=>nav(buildingFlow?'/dimensionnements/nouveau/immeuble':`/dimensionnements/${id||'jean'}/appareils`)}><span>Modifier</span><I.Pencil size={14}/></button></div><dl>{customerContext&&<SizingCustomerSummary customer={customerContext}/>}<div><dt>Consommation quotidienne</dt><dd>{dailyKwh} kWh / jour</dd></div><div><dt>Pic de puissance estimé</dt><dd>{peakKw} kW</dd></div><div><dt>Option sélectionnée</dt><dd>{selectedConfiguration.title}</dd></div><div><dt>Rôle du réseau</dt><dd>{selectedConfiguration.gridRole}</dd></div><div><dt>Réserve cible</dt><dd>{selectedConfiguration.target}</dd></div></dl></section>
        {installationSite && <SizingSiteSummary site={installationSite} />}
        <section className="railCard recommendationKnowMore"><I.Lightbulb size={22}/><div><h2>À expliquer au client</h2><p>{selectedConfiguration.gridCopy} Cette option prévoit une réserve d’environ {selectedConfiguration.target} pour vos usages essentiels.</p></div></section>
      </aside>
    </div>
  </section>
}
