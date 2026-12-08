import { useEffect, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { allUsageDays, applianceCatalog, applianceUsage, initialApplianceUsageSlots, updateApplianceUsageSlot, type Appliance } from '../../../domain/sizing'
import { normaliseClockTime } from '../../../shared/lib/clock-times'
import { Button, Stepper, TimeSlotEditor, WeekdayPicker } from '../../../shared/ui'
import { ApplianceVisual } from './ApplianceVisual'
import { formatApplianceEnergy } from './format-appliance-energy'

export function AddAppliance({close,save,initial}:{close:()=>void,save:(a:Appliance)=>void,initial?:Appliance}){
  const options=applianceCatalog;
  const [name,setName]=useState(initial?.name||''),[deviceQuery,setDeviceQuery]=useState(initial?.name||''),[deviceMenuOpen,setDeviceMenuOpen]=useState(false),[watts,setWatts]=useState(initial?.watts||120),[quantity,setQuantity]=useState(initial?.quantity||1),[measurement,setMeasurement]=useState<'watts'|'voltage'>('watts'),[voltage,setVoltage]=useState(220),[current,setCurrent]=useState(1),[brand,setBrand]=useState(initial?.brand||''),[detail,setDetail]=useState(initial?.detail||''),[notes,setNotes]=useState(initial?.notes||''),[notesOpen,setNotesOpen]=useState(Boolean(initial?.notes)),[images,setImages]=useState<string[]>(initial?.images||[]);
  const [slots, setSlots] = useState(() => initialApplianceUsageSlots(initial))
  const [usageDays, setUsageDays] = useState(() => initial?.usageDays ?? allUsageDays)
  const category=options.find(option=>option.name===name)?.category||'Autres';
  const applianceDetails:Record<string,{label:string;options:string[]}>={
    'Télévision':{label:"Taille d’écran",options:['21″','32″','43″','55″','65″ et plus']},
    'Ampoule LED':{label:"Type d’ampoule",options:['Standard','Spot','Tube']},
    'Réfrigérateur':{label:'Type de réfrigérateur',options:['Simple porte','Double porte','Congélateur en haut','Side by side']},
    'Mixeur':{label:'Type de mixeur',options:['Blender','Mixeur plongeant','Robot de cuisine']},
    'Routeur Wi‑Fi':{label:'Norme Wi‑Fi',options:['Wi‑Fi 4','Wi‑Fi 5','Wi‑Fi 6']},
    'Ventilateur':{label:'Type de ventilateur',options:['Sur pied','De table','Plafond']},
    'Micro-ondes':{label:'Capacité',options:['20 L','25 L','30 L et plus']},
    'Lave-linge':{label:'Capacité',options:['5 kg','7 kg','10 kg et plus']},
    'Cuiseur de riz':{label:'Capacité',options:['1 L','1,8 L','3 L et plus']},
    'Ordinateur portable':{label:"Taille d’écran",options:['11″','13″','15″','17″']},
    'Fer à repasser':{label:'Détail de l’appareil',options:[]}
  };
  const selectedDevice=options.find(option=>option.name===name);
  const metadata=applianceDetails[name]||{label:'Détail de l’appareil',options:[]};
  const devicePickerRef=useRef<HTMLDivElement>(null);
  const imageInputRef=useRef<HTMLInputElement>(null);
  useEffect(()=>{const closePicker=(event:MouseEvent)=>{if(devicePickerRef.current&&!devicePickerRef.current.contains(event.target as Node))setDeviceMenuOpen(false)};document.addEventListener('mousedown',closePicker);return()=>document.removeEventListener('mousedown',closePicker)},[]);
  const normaliseSearch=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
  const matchingOptions=options.filter(option=>normaliseSearch(option.name).includes(normaliseSearch(deviceQuery)));
  const selectDevice=(next:{name:string;watts:number})=>{setName(next.name);setDeviceQuery(next.name);setWatts(next.watts);setDetail('');setDeviceMenuOpen(false)};
  const updateDeviceQuery=(value:string)=>{setDeviceQuery(value);setName(value);setDetail('');setDeviceMenuOpen(true);const exact=options.find(option=>normaliseSearch(option.name)===normaliseSearch(value));if(exact)setWatts(exact.watts)};
  const addImages=(files:FileList|null)=>Array.from(files||[]).filter(file=>file.type.startsWith('image/')).slice(0,4-images.length).forEach(file=>{const reader=new FileReader();reader.onload=()=>setImages(current=>current.length<4?[...current,String(reader.result)]:current);reader.readAsDataURL(file)});
  const usage = applianceUsage(slots)
  const hours = usage?.hours ?? 0
  const hoursLabel = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(hours)
  const usageError = !usageDays.length ? 'Sélectionnez au moins un jour d’utilisation.' : !usage ? 'Renseignez des créneaux valides et sans chevauchement.' : ''
  const effectiveWatts=measurement==='voltage'?Math.max(0,Math.round(voltage*current)):watts;
  const canSave = Boolean(name.trim()) && Number.isFinite(effectiveWatts) && effectiveWatts > 0 && !usageError
  const submit = () => {
    if (!canSave || !usage) return
    save({
      id: initial?.id || crypto.randomUUID(), name, category, watts: effectiveWatts, hours, quantity, period: usage.period,
      slots: slots.map(slot => ({ ...slot, from: normaliseClockTime(slot.from), to: normaliseClockTime(slot.to) })),
      usageDays, brand, detailLabel: metadata.label, detail, notes, images,
    })
    close()
  }
  return <div className="overlay"><div className="modal applianceModal referenceModal" role="dialog" aria-modal="true" aria-labelledby="appliance-editor-title">
    <div className="referenceModalHeader"><div><h1 id="appliance-editor-title">{initial?'Mettre à jour un appareil':'Ajouter un appareil'}</h1><p>{initial?'Vérifiez avec le client la quantité, la puissance et les horaires d’utilisation.':'Renseignez ce que le client utilise habituellement : Djúa calculera automatiquement son impact.'}</p></div><button className="close" aria-label="Fermer" onClick={close}><I.X size={23}/></button></div>
    <div className="referenceModalBody"><div className="referenceModalForm"><div className="referenceModalTop">
      <div className="referenceModalMain">
        <section className="modalTopDetails">
          <div className="deviceForm">
            <label>Quel appareil souhaitez-vous ajouter ?<div className="devicePicker" ref={devicePickerRef}><div className="deviceSelect searchableDeviceSelect">{selectedDevice?<ApplianceVisual name={name} variant="compact"/>:<I.Search className="deviceSearchIcon" size={19}/>}<input role="combobox" aria-expanded={deviceMenuOpen} aria-controls="appliance-options" aria-autocomplete="list" value={deviceQuery} onChange={event=>updateDeviceQuery(event.target.value)} onFocus={()=>setDeviceMenuOpen(true)} onBlur={()=>setDeviceMenuOpen(false)} onKeyDown={event=>{if(event.key==='Escape')setDeviceMenuOpen(false)}} placeholder="Rechercher ou saisir un appareil"/><button type="button" className="plain" aria-label="Afficher les appareils" onMouseDown={event=>event.preventDefault()} onClick={()=>setDeviceMenuOpen(!deviceMenuOpen)}><I.ChevronDown size={18}/></button></div>{deviceMenuOpen&&<div id="appliance-options" className="deviceOptions" role="listbox">{matchingOptions.length?matchingOptions.map(option=><button type="button" role="option" aria-selected={option.name===name} key={option.name} onMouseDown={event=>event.preventDefault()} onClick={()=>selectDevice(option)}><ApplianceVisual name={option.name} variant="compact"/><span>{option.name}</span></button>):<span className="noDeviceMatch">Aucun appareil correspondant — utilisez ce nom personnalisé.</span>}</div>}</div></label>
            <div className="applianceMetadata"><label>Marque<input value={brand} onChange={event=>setBrand(event.target.value)} placeholder="Ex. : Samsung"/></label><label>{metadata.label}<select disabled={!metadata.options.length} value={detail} onChange={event=>setDetail(event.target.value)}><option value="">{metadata.options.length?'Sélectionnez une option':'Non applicable à cet appareil'}</option>{metadata.options.map(option=><option key={option}>{option}</option>)}</select></label></div>
            <div className="appliancePhotos"><div><b>Photos de l’appareil <span>(optionnel)</span></b><small>Ajoutez jusqu’à 4 photos pour faciliter son identification.</small></div><input ref={imageInputRef} className="deviceImageInput" type="file" accept="image/*" multiple onChange={event=>{addImages(event.target.files);event.currentTarget.value=''}}/><button type="button" className="addAppliancePhotos" onClick={()=>imageInputRef.current?.click()} disabled={images.length>=4}><I.ImagePlus size={17}/> Ajouter des photos</button>{images.length>0&&<div className="devicePhotoPreviews">{images.map((image,index)=><div key={image}><img src={image} alt={`Photo ${index+1} de l’appareil`}/><button type="button" aria-label={`Supprimer la photo ${index+1}`} onClick={()=>setImages(current=>current.filter((_,photoIndex)=>photoIndex!==index))}><I.X size={13}/></button></div>)}</div>}</div>
            <div className="quantityLine"><div><b>Quantité</b><Stepper value={quantity} set={setQuantity}/></div><span>pièce(s)</span></div>
          </div>
        </section>
      </div></div>
      <section className="electricalSection">
        <h3>Puissance de l’appareil</h3>
        <p>Utilisez la valeur indiquée sur l’étiquette. Si vous ne l’avez pas, la valeur suggérée suffit pour commencer.</p>
        <div className="toggle">
          <button type="button" onClick={()=>setMeasurement('watts')} className={measurement==='watts'?'selected':''}><I.Zap size={17}/> Puissance en watts (W)</button>
          <button type="button" onClick={()=>setMeasurement('voltage')} className={measurement==='voltage'?'selected':''}><I.Gauge size={17}/> Estimation en monophasé (V × A)</button>
        </div>
        {measurement === 'watts' ? <>
          <label>Puissance<div className="powerInput"><input type="number" min="1" value={watts} onChange={event=>setWatts(Math.max(1,+event.target.value))}/><span>W</span></div></label>
          {name && <div className="suggestedValue">Valeur suggérée pour cet appareil <I.Info size={14}/></div>}
        </> : <>
          <div className="voltageCurrentFields">
            <label>Tension<div className="powerInput"><input aria-label="Tension en volts" type="number" min="0" value={voltage} onChange={event=>setVoltage(Math.max(0,+event.target.value))}/><span>V</span></div></label>
            <label>Courant<div className="powerInput"><input aria-label="Courant en ampères" type="number" min="0" step="0.1" value={current} onChange={event=>setCurrent(Math.max(0,+event.target.value))}/><span>A</span></div></label>
            <div className="calculatedPower">Puissance apparente <strong>{effectiveWatts} VA</strong></div>
          </div>
          <p>Djúa utilise cette valeur comme estimation haute. Si l’étiquette indique des watts, utilisez cette valeur.</p>
        </>}
      </section>
      <section className="usageSection">
        <h3>Quand le client utilise-t-il cet appareil ?</h3>
        <p>Indiquez les créneaux habituels pour estimer les besoins en batterie.</p>
        <div className="usageLayout">
          <b>Jours d’utilisation</b>
          <WeekdayPicker label="Jours d’utilisation" selected={usageDays} onChange={setUsageDays} />
          <b>Créneaux d’utilisation</b>
          <TimeSlotEditor slots={slots} onChange={setSlots} updateSlot={updateApplianceUsageSlot}
            newSlot={{ from: '15:00', to: '17:00', automaticEnd: true }} total={<><b>{hoursLabel} h</b> / jour</>} />
          {usageError && <p className="applianceUsageError" role="status">{usageError}</p>}
        </div>
        <button type="button" className="notesToggle" aria-expanded={notesOpen} onClick={() => setNotesOpen(!notesOpen)}>
          {notesOpen ? <I.ChevronUp size={16} /> : <I.ChevronDown size={16} />} Ajouter des notes (optionnel)
        </button>
        {notesOpen && <label className="applianceNotes">Informations complémentaires<textarea value={notes} onChange={event => setNotes(event.target.value)} placeholder="Ex. : modèle, état de l’appareil ou toute information utile…" /></label>}
      </section>
    </div>
    <aside className="appliancePreviewRail">
      <div className={'preview appliancePreview ' + (!name.trim() ? 'emptyPreview' : '')}>
        {name.trim() ? <ApplianceVisual name={name} variant="preview" /> : <div className="emptyPreviewSpace" />}
        <div className="previewTitle"><h2>{name.trim() || '—'}</h2><span>× {name.trim() ? quantity : 0}</span></div>
        <p>{name.trim() ? effectiveWatts : 0} {measurement === 'voltage' ? 'VA estimés' : 'W'} / unité</p>
        <p>{name.trim() ? hoursLabel : 0} h / jour</p>
        <hr />
        <small>Consommation estimée</small>
        <strong>{formatApplianceEnergy(name.trim() ? effectiveWatts * hours * quantity : 0)} / jour</strong>
        {name.trim() && usageDays.length < allUsageDays.length &&
          <p>{formatApplianceEnergy(effectiveWatts * hours * quantity * usageDays.length)} / semaine</p>}
      </div>
    </aside></div>
    <footer><Button secondary onClick={close}>Annuler</Button>
      <Button disabled={!canSave} onClick={submit}>{initial ? 'Enregistrer les modifications' : 'Ajouter l’appareil'}</Button>
    </footer>
  </div></div>
}
