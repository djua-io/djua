import type { PersonalSettings, SettingsRole, WorkspaceSettings } from './settings'
import type { NotificationRule } from './settings-catalog'
import type { ReportRow } from './reports'
export type LocalNotification = { id: string; ruleId: string; group: 'quotes'|'commissioning'|'monitoring'|'interventions'; label: string; detail: string; route: string; critical: boolean }
export function localNotifications(rows: ReportRow[], settings: WorkspaceSettings, personal: PersonalSettings, role: SettingsRole, at: string, rulesForShop: (shopId?: string) => NotificationRule[] = () => settings.notifications.rules): LocalNotification[] {
 const clock = new Intl.DateTimeFormat('en-GB',{timeZone:settings.organization.timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(at))
 const n = settings.notifications, quiet = n.quiet && (n.quietStart < n.quietEnd ? clock >= n.quietStart && clock < n.quietEnd : clock >= n.quietStart || clock < n.quietEnd)
 if (!n.app) return []
 return rows.flatMap(row => {
  let ruleId = '', group: LocalNotification['group'] = 'monitoring', route = ''
  if(row.module==='quotes') { group='quotes';ruleId=({Accepté:'accepted',Refusé:'refused',Expiré:'expired',Partagé:'reminder'} as Record<string,string>)[row.status] || '';route='/devis/'+encodeURIComponent(row.id) }
  if(row.module==='commissioning') {group='commissioning';ruleId=({'Planifiée':'commission-planned','En retard':'commission-late','Terminée':'commission-done'} as Record<string,string>)[row.status]||'';route='/mise-en-service?dossier='+encodeURIComponent(row.id)}
  if(row.module==='interventions') {group='interventions';ruleId=({'Affecté':'ticket-assigned','Intervention planifiée':'ticket-planned','Résolu':'ticket-resolved','Clôturé':'ticket-closed'} as Record<string,string>)[row.status]||'';route='/interventions?ticket='+encodeURIComponent(row.id)}
  if(row.module==='installations') {ruleId=row.status==='Critique'?'critical':row.missingData?'communication':row.productionIssue?'production':row.consumptionIssue?'consumption':row.integrityIssue?'movement':'';route='/installations/'+row.id}
  const rule=rulesForShop(row.shopId).find(r=>r.id===ruleId), critical=row.priority==='Critique'||row.status==='Critique'
  if(!rule?.enabled||!rule.roles.includes(role)||!rule.channels.includes('app')||!personal.notifications[group]||quiet&&!(critical&&n.criticalBypass)) return []
  if(group==='quotes' && ruleId==='reminder' && !settings.quotes.autoReminder) return []
  if(group==='quotes' && ['reminder','expired'].includes(ruleId) && !settings.quotes.notifyOwner && role==='sales') return []
  if(group==='quotes' && !settings.quoteStatuses.find(s=>s.status===row.status)?.activity) return []
  return [{id:row.id+':'+row.status,ruleId,group,label:rule.label,detail:row.client+' · '+row.id+' · '+row.status,route,critical}]
 }).sort((a,b)=>Number(b.critical)-Number(a.critical))
}
