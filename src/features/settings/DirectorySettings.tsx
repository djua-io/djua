import { useState } from 'react'
import { Pencil, Wrench } from 'lucide-react'
import type { FieldTechnician } from '../../domain/field-operations'
import { demoTechnicianIdentity } from '../../domain/workspace-access'
import type { WorkspaceSettings } from '../../domain/settings'
import { activatableRow, Button, DataTable, Input, Select, TableEmptyState } from '../../shared/ui'
import { readFieldTeam } from '../operations'
import { isDemoWorkspace } from '../access/workspace'
import { ImageSetting, SettingsPanel, SettingsToggle, type SettingsUpdate } from './SettingsPanels'

const skills = { installation: 'Installation', production: 'Production', consumption: 'Consommation', integrity: 'Intégrité', communication: 'Communication' } as const

export function DirectorySettings({ settings, update }: { settings: WorkspaceSettings; update: SettingsUpdate }) {
  const [query, setQuery] = useState(''), [filter, setFilter] = useState('all'), [page, setPage] = useState(1)
  const [draft, setDraft] = useState<FieldTechnician | null>(null), [error, setError] = useState('')
  const stored = settings.directory.team
  const profileId = (id: string) => isDemoWorkspace() ? demoTechnicianIdentity(id) : id
  const team = readFieldTeam().map(member => {
    const profile = stored.find(item => profileId(item.id) === member.id)
    return profile ? { ...member, zones: profile.zones, skills: profile.skills, available: profile.available, photo: profile.photo } : member
  })
  const filtered = team.filter(member => `${member.name} ${member.zones.join(' ')}`.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr')) && (filter === 'all' || String(member.available) === filter))
  const pageCount = Math.max(1, Math.ceil(filtered.length / 6)), currentPage = Math.min(page, pageCount)
  const rows = filtered.slice((currentPage - 1) * 6, currentPage * 6)
  const apply = () => {
    if (!draft) return
    const zones = draft.zones.map(zone => zone.trim()).filter(Boolean)
    if (!zones.length || !draft.skills.length) { setError('Renseignez au moins une zone et une compétence.'); return }
    update('directory.team', [...stored.filter(member => profileId(member.id) !== draft.id), { ...draft, zones }])
    setDraft(null)
    setError('')
  }

  return <>
    <SettingsPanel title="Équipes terrain" icon={Wrench}>
      <div className="configurationDirectoryTools">
        <Input aria-label="Rechercher dans les équipes terrain" type="search" placeholder="Rechercher un technicien ou une zone…" value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} />
        <Select aria-label="Filtrer les techniciens" value={filter} onChange={event => { setFilter(event.target.value); setPage(1) }}><option value="all">Tous</option><option value="true">Disponibles</option><option value="false">Indisponibles</option></Select>
      </div>
      <div className="configurationTableScroll"><DataTable aria-label="Équipes terrain"><thead><tr><th>Nom</th><th>Couverture / compétences</th><th>État</th><th>Action</th></tr></thead><tbody>{rows.map(member => <tr key={member.id} aria-label={`Modifier ${member.name}`} {...activatableRow(() => { setDraft(member); setError('') })}>
        <td><b>{member.name}</b></td><td>{member.zones.join(' · ')}<small>{member.skills.map(skill => skills[skill]).join(' · ')}</small></td><td><span className="configurationTag">{member.available ? 'Disponible' : 'Indisponible'}</span></td>
        <td><Button secondary aria-label={'Modifier ' + member.name} onClick={() => { setDraft(member); setError('') }}><Pencil size={15} /></Button></td>
      </tr>)}</tbody></DataTable></div>
      {!rows.length && <TableEmptyState icon={Wrench} title="Aucun technicien trouvé" description="Les techniciens apparaissent après activation de leur compte et rattachement à un shop." />}
      {pageCount > 1 && <div className="configurationPagination"><Button secondary disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Précédent</Button><span>{currentPage} / {pageCount}</span><Button secondary disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Suivant</Button></div>}
    </SettingsPanel>
    {draft && <SettingsPanel title={draft.name} icon={Wrench}>
      <div className="configurationFields">
        <label>Zones (séparées par des virgules)<Input value={draft.zones.join(',')} onChange={event => setDraft({ ...draft, zones: event.target.value.split(',') })} /></label>
        <SettingsToggle label="Disponible pour affectation" checked={draft.available} onChange={available => setDraft({ ...draft, available })} />
        <fieldset><legend>Compétences</legend>{(Object.keys(skills) as FieldTechnician['skills']).map(skill => <SettingsToggle key={skill} label={skills[skill]} checked={draft.skills.includes(skill)} onChange={checked => setDraft({ ...draft, skills: checked ? [...draft.skills, skill] : draft.skills.filter(item => item !== skill) })} />)}</fieldset>
      </div>
      <ImageSetting label="Photo de la personne" value={draft.photo || ''} onChange={photo => setDraft({ ...draft, photo })} onError={setError} />
      {error && <p role="alert" className="configurationError">{error}</p>}
      <div className="configurationInlineActions"><Button onClick={apply}>Appliquer à la configuration</Button><Button secondary onClick={() => setDraft(null)}>Annuler</Button></div>
    </SettingsPanel>}
  </>
}
