import { useState } from 'react'
import { Pencil, Plug, Plus, Search, Trash2 } from 'lucide-react'
import { dailyWh, type Appliance } from '../../../domain/sizing'
import { Button, FilterTabs, Stepper, TableEmptyState } from '../../../shared/ui'
import { ApplianceVisual } from './ApplianceVisual'
import { formatApplianceEnergy } from './format-appliance-energy'

export function SizingApplianceList({ items, onChange, onAdd, onEdit }: { items: Appliance[]; onChange: (items: Appliance[]) => void; onAdd: () => void; onEdit: (item: Appliance) => void }) {
  const [search, setSearch] = useState('')
  const [period, setPeriod] = useState('Tous')
  const filtered = items.filter(item => item.name.toLowerCase().includes(search.toLowerCase()) && (period === 'Tous' || item.period === period))
  return <section className="applianceCard">
    <div className="applianceToolbar"><h2>Appareils à couvrir</h2><div><div className="search"><Search size={18} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Rechercher un appareil" aria-label="Rechercher un appareil" /></div><Button onClick={onAdd}><Plus size={17} />Ajouter un appareil</Button></div></div>
    <FilterTabs label="Période d’utilisation des appareils" value={period} onChange={setPeriod} options={[
      {value:'Tous',label:'Tous',count:items.length},
      {value:'Jour',label:'Jour seulement',count:items.filter(item=>item.period==='Jour').length},
      {value:'Nuit',label:'Nuit seulement',count:items.filter(item=>item.period==='Nuit').length},
      {value:'Les deux',label:'Jour et nuit',count:items.filter(item=>item.period==='Les deux').length},
    ]}/>
    <div className="applianceRows">{items.length === 0 && !search && period === 'Tous' ? <div className="emptyApplianceState"><i><Plug size={30} /></i><h3>Commencez par ajouter un appareil</h3><p>Ajoutez les appareils que le client souhaite alimenter. Une liste approximative suffit pour démarrer.</p><Button onClick={onAdd}><Plus size={16} />Ajouter un appareil</Button></div> : <>
      {filtered.map(item => <div className="applianceRow" key={item.id}>
        <ApplianceVisual name={item.name} /><span className="applianceName"><b>{item.name}</b><small>{item.watts} W　•　{Number(item.hours.toFixed(2))} h/jour　•　{item.period}{item.usageDays && item.usageDays.length < 7 && `　•　${item.usageDays.length} j/sem.`}</small></span>
        <Stepper value={item.quantity} label={item.name} set={value => onChange(items.map(current => current.id === item.id ? {...current,quantity:value} : current))} />
        <span className="applianceUsage"><b>{item.watts} W <small>/ unité</small></b><small>{formatApplianceEnergy(dailyWh(item))}/jour</small></span>
        <button type="button" className="plain editAppliance" aria-label={'Modifier ' + item.name} onClick={() => onEdit(item)}><Pencil size={17} /></button>
        <button type="button" className="plain removeAppliance" aria-label={'Supprimer ' + item.name} onClick={() => onChange(items.filter(current => current.id !== item.id))}><Trash2 size={18} /></button>
      </div>)}
      {filtered.length === 0 && <TableEmptyState icon={Plug} title="Aucun appareil trouvé" description="Modifiez les filtres ou recherchez un autre appareil à alimenter." onReset={() => {setSearch('');setPeriod('Tous')}} />}
    </>}</div>
  </section>
}
