import { powerPeriod } from '../../domain/power-history'
import { usePowerHistory } from './usePowerHistory'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as I from 'lucide-react'
import { measure } from '../../domain/demo-telemetry'
import { InstallationPeriodFilter, type InstallationPeriod } from './InstallationPeriodFilter'
import { InstallationStatusBadge as Badge } from './InstallationStatusBadge'
import { InstallationTabs } from './InstallationTabs'
import type { useDemoTelemetry } from './useDemoTelemetry'

type Feed = ReturnType<typeof useDemoTelemetry>
type Tone = React.ComponentProps<typeof Badge>['kind']

function Metric({ icon: Icon, title, label, tone, values }: {
  icon: I.LucideIcon; title: string; label: string; tone: Tone; values: [string, string][]
}) {
  return <article className={'installationMetric ' + (tone === 'offline' ? 'critical' : tone)}>
    <i><Icon size={25}/></i><div><header><b>{title}</b><Badge text={label} kind={tone}/></header>
      <div className="twoValues">{values.map(([name, value]) =>
        <span key={name}><small>{name}</small><b>{value}</b></span>)}</div>
    </div>
  </article>
}

const clock = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Kinshasa', hour: '2-digit', minute: '2-digit', second: '2-digit' })

function PowerChart({ range, back, setBack, connecting }: {
  range: ReturnType<typeof powerPeriod>; back: number; setBack: (n: number) => void; connecting: boolean
}) {
  const { start, end, chart: shown, step, older } = range
  const windowMs = end - start
  const date = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Kinshasa', day: 'numeric', month: 'short' })
  const tick = (t: number) => windowMs === 86400000 ? clock.format(t).slice(0, 5) : date.format(t)
  const powers = shown.flatMap(p => [p.solar ?? 0, p.load ?? 0])
  const floor = Math.min(0, ...powers)
  const peak = Math.max(0, ...powers)
  const x = (time: number) => 44 + (time - start) / windowMs * 746
  const y = (value: number) => 188 - (value - floor) / (peak - floor || 1) * 160
  return <section className="installationCard energyChart">
    <header><h2>Puissance mesurée (W)</h2><div className="chartDateControl">
      <button type="button" className="chartDateShift" aria-label="Période précédente" disabled={!older} onClick={() => setBack(back + 1)}><I.ChevronLeft size={16}/></button>
      <button type="button" className="chartDateDisplay" onClick={() => setBack(0)} title="Revenir au direct"><I.CalendarDays size={16}/>{date.format(start)} – {date.format(end - 1)}</button>
      <button type="button" className="chartDateShift" aria-label="Période suivante" disabled={!back} onClick={() => setBack(back - 1)}><I.ChevronRight size={16}/></button>
    </div></header>
    <div className="chartFrame"><svg viewBox="0 0 800 210" role="img" aria-label="Puissance solaire et consommation mesurées sur la période sélectionnée">
      <g className="chartGrid">{[20,62,104,146,188].map(row => <line key={row} x1="44" x2="790" y1={row} y2={row}/>)}</g>
      {!shown.length && <text x="417" y="108" textAnchor="middle" fill="#76839a" fontSize="13">{connecting ? 'Connexion au boîtier…' : 'Aucune mesure sur cette période'}</text>}
      {(['solar', 'load'] as const).map(key => <g key={key} className={key === 'solar' ? 'chartProduction' : 'chartConsumption'}>
        {shown.map((point, i) => {
          const value = point[key], prev = shown[i - 1]
          if (value === null) return null
          return <g key={point.time}>
            {prev && prev[key] !== null && point.time - prev.time <= step &&
              <line x1={x(prev.time)} y1={y(prev[key])} x2={x(point.time)} y2={y(value)}/>}
            <circle cx={x(point.time)} cy={y(value)} r="2"><title>{date.format(point.time)} {clock.format(point.time)} · {measure(value, 'W')}</title></circle>
          </g>
        })}
      </g>)}
    </svg><div className="chartAxis">{[0,1,2,3,4].map(i => <span key={i}>{tick(Math.min(end - 1, start + i * windowMs / 4))}</span>)}</div></div>
    <footer><span className="prod">Production solaire</span><span className="cons">Consommation mesurée</span></footer>
  </section>
}

export function DemoOverview({ feed, period, setPeriod, canCreate }: {
  feed: Feed; period: InstallationPeriod; setPeriod: (period: InstallationPeriod) => void; canCreate: boolean
}) {
  const navigate = useNavigate()
  const { summary: item, online, connecting, last, partial, gps, point } = feed
  const communication = connecting ? 'Connexion…' : online ? 'Active' : 'Hors ligne'
  const tone = connecting ? 'watch' : online ? 'online' : 'offline'
  const position = gps ? 'Reçue' : feed.usingSaved ? 'Mémorisée' : 'Indisponible'
  const create = () => navigate('/interventions?installation=' + item.id)
  const days = parseInt(period) || 1
  const archive = usePowerHistory()
  const [back, setBack] = useState(0)
  const range = powerPeriod(archive, feed.history, Date.now(), days, back)
  const missingSolar = point?.solar == null || feed.components.solar === 'unavailable'
  const missingLoad = point?.load == null
  return <section className="workspacePage installationDetailPage">
    <header className="workspaceHeading installationDetailHead"><div><span><h1>{item.client}</h1><Badge text={communication} kind={tone}/></span>
      <p>{item.id}<b>•</b>{item.site}<b>•</b>{item.location}<b>•</b>Dernière donnée reçue : {last}</p></div>
      <div><InstallationPeriodFilter period={period} onChange={next => { setBack(0); setPeriod(next) }}/>{canCreate && <button className="installationPrimaryAction" onClick={create}><I.Wrench size={16}/>Créer une intervention</button>}</div>
    </header>
    <InstallationTabs id={item.id} active=""/>
    <section className="installationMetricGrid">
      <Metric icon={I.Sun} title="Production solaire" label={missingSolar ? 'Indisponible' : 'Mesurée'} tone={missingSolar ? 'watch' : 'normal'}
        values={[['Cumul observé', measure(range.energy, 'Wh')], ['Actuellement', item.production]]}/>
      <Metric icon={I.BarChart3} title="Consommation" label={missingLoad ? 'Indisponible' : partial ? 'Partielle' : 'Mesurée'} tone={missingLoad || partial ? 'watch' : 'normal'}
        values={[['Moyenne observée', measure(range.load, 'W')], ['Actuellement', measure(point?.load, 'W')]]}/>
      <Metric icon={I.Wifi} title="Communication" label={communication} tone={tone}
        values={[['Boîtier', online ? 'connecté' : communication], ['Dernière donnée', last]]}/>
      <Metric icon={I.MapPin} title="Boîtier & localisation" label={item.integrityNeedsCheck || !gps ? 'À vérifier' : 'Reçue'} tone={item.integrityNeedsCheck || !gps ? 'watch' : 'secure'}
        values={[['Position', position], ['Intégrité', item.boxIntegrity]]}/>
    </section>
    <section className="installationDetailGrid">
      <div className="installationMainColumn">
        <PowerChart range={range} back={back} setBack={setBack} connecting={connecting}/>
        <section className="installationCard technicalCard"><header><h2><I.Gauge size={19}/>Mesures techniques</h2></header><div>
          {[
            { title: 'Solaire', icon: I.Sun, values: [[feed.voltage,'Tension'],[feed.current,'Courant'],[item.production,'Puissance']] },
            { title: 'Batterie', icon: I.Battery, values: [[feed.battery,'Tension'],[feed.batteryCurrent,'Courant']] },
            { title: 'GPS', icon: I.MapPin, values: [[item.boxPosition,'Position']] },
            { title: 'Boîtier', icon: I.Radio, values: [[item.id,'Identifiant'],[point ? clock.format(point.time) : '—','Réception à Kinshasa']] },
          ].map(({title,icon:Icon,values}) => <article key={title}><i><Icon size={16}/></i><div><b>{title}</b><span>{values.map(([value,label]) => <strong key={label}>{value}<small>{label}</small></strong>)}</span></div></article>)}
        </div></section>
      </div>
      <aside className="installationRail">
        <section className="installationCard installationSummary"><header><h2>Résumé installation</h2></header><dl>
          <dt><I.UserRound size={15}/>Client</dt><dd>{item.client}</dd>
          <dt><I.House size={15}/>N° installation</dt><dd>{item.id}</dd>
          <dt><I.SolarPanel size={15}/>Type</dt><dd>{item.site}</dd>
          <dt><I.MapPin size={15}/>Localisation</dt><dd>{item.location}</dd>
          <dt><I.Radio size={15}/>Communication</dt><dd><Badge text={communication} kind={tone}/></dd>
          <dt><I.MapPin size={15}/>Position boîtier</dt><dd><Badge text={position} kind={gps ? 'secure' : 'watch'}/></dd>
          <dt><I.ShieldCheck size={15}/>Intégrité boîtier</dt><dd><Badge text={item.boxIntegrity} kind={item.integrityNeedsCheck ? 'watch' : 'secure'}/></dd>
          <dt><I.Sparkles size={15}/>Statut global</dt><dd><Badge text={item.global} kind={item.status}/></dd>
          <dt><I.CalendarDays size={15}/>Dernière donnée</dt><dd>{last}</dd>
        </dl></section>
        {canCreate && <section className="installationCard quickActions"><h2>Actions rapides</h2><button className="primary" onClick={create}><I.Wrench size={17}/>Créer une intervention</button></section>}
      </aside>
    </section>
  </section>
}
