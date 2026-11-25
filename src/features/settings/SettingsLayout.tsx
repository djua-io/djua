import type { ReactNode } from 'react'
import { Info, ShieldCheck, type LucideIcon } from 'lucide-react'
import { Select } from '../../shared/ui'
import './settings-page.css'

export type SettingsSection = { id: string; label: string; icon: LucideIcon; description: string }

export function SettingsLayout({ workspaceName, workspaceLabel = 'Organisation', description = 'Gérez votre organisation, vos équipes et votre compte.', logo, scope, notice, sections, section, onSectionChange, children }: {
  workspaceName: string
  workspaceLabel?: string
  description?: string
  logo?: string
  scope: string
  notice: string
  sections: readonly SettingsSection[]
  section: string
  onSectionChange: (section: string) => void
  children: ReactNode
}) {
  return <section className="workspacePage configurationPage">
    <div className="configurationPageHeading">
      <div><h1>Paramètres</h1><p>{description}</p></div>
      <span className="configurationScope"><ShieldCheck size={17} />{scope}</span>
    </div>
    <div className="configurationLocal"><Info size={17} /><span>{notice}</span></div>
    <label className="configurationMobileNav">Rubrique
      <Select value={section} onChange={event => onSectionChange(event.target.value)}>
        {sections.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </Select>
    </label>
    <div className="configurationLayout">
      <aside className="configurationNav">
        <small>ESPACE DE TRAVAIL</small>
        <div className="configurationIdentity">
          {logo ? <img src={logo} alt="" /> : <span>{workspaceName.slice(0, 2).toUpperCase()}</span>}
          <div><b>{workspaceName}</b><small>{workspaceLabel}</small></div>
        </div>
        <nav aria-label="Rubriques des paramètres">
          {sections.map(({ id, label, icon: Icon }) => <button type="button" key={id} aria-current={section === id ? 'page' : undefined} onClick={() => onSectionChange(id)}>
            <Icon size={19} /><span>{label}</span>
          </button>)}
        </nav>
      </aside>
      <div className="configurationWorkspace">{children}</div>
    </div>
  </section>
}
