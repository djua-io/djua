import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CircleCheck } from 'lucide-react'
import type { SettingsRole } from '../../domain/settings'
import { localNotifications } from '../../domain/notifications'
import { workspaceStorage } from '../access/workspace'
import { Button, Drawer, TableEmptyState } from '../../shared/ui'
import {useWorkspaceSettings,usePersonalSettings} from '../settings/preferences'
import {settingsChanged} from '../settings/data'
import { readReportRows, reportPrincipal } from '../reports/data'
import './notifications.css'
export function NotificationCenter({role}: {role:SettingsRole}) {
 const settings=useWorkspaceSettings(),personal=usePersonalSettings(role),[open,setOpen]=useState(false),[now,setNow]=useState(()=>new Date().toISOString()),[rows,setRows]=useState(()=>readReportRows()),[seen,setSeen]=useState<string[]>(()=>workspaceStorage.get('djua-notifications-read:'+reportPrincipal().userId,[])),[error,setError]=useState('')
 useEffect(()=>{const refresh=()=>{setRows(readReportRows());setNow(new Date().toISOString())};refresh();setSeen(workspaceStorage.get('djua-notifications-read:'+reportPrincipal().userId,[]));const timer=window.setInterval(refresh,30000);window.addEventListener('focus',refresh);window.addEventListener(settingsChanged,refresh);window.addEventListener('djua-operations-changed',refresh);window.addEventListener('djua-quotes-changed',refresh);return()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener(settingsChanged,refresh);window.removeEventListener('djua-operations-changed',refresh);window.removeEventListener('djua-quotes-changed',refresh)}},[role])
 const events=localNotifications(rows,settings,personal,role,now),unread=events.filter(e=>!seen.includes(e.id))
 const markRead=()=>{try{const next=[...new Set([...seen,...events.map(e=>e.id)])].slice(-1000);workspaceStorage.set('djua-notifications-read:'+reportPrincipal().userId,next);setSeen(next)}catch{setError('Lecture non enregistrée : stockage indisponible.')}}
 return <><button className="headerBell" aria-label={'Notifications'+(unread.length?' · '+unread.length+' non lues':'')} onClick={()=>setOpen(true)}><Bell size={19}/>{unread.length>0&&<i/>}</button>{open&&<Drawer title="Notifications" subtitle="États actuels dans votre périmètre · démonstration locale" onClose={()=>setOpen(false)}><div className="localNotifications"><p>Les règles, préférences personnelles et horaires de silence sont appliqués. Aucun message externe n’est envoyé.</p>{settings.notifications.dailyDigest&&<p>Résumé quotidien à {settings.notifications.dailyTime} (affichage local).</p>}{settings.notifications.weeklyDigest&&<p>Résumé hebdomadaire : {['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'][settings.notifications.weeklyDay]}.</p>}{error&&<p role="alert">{error}</p>}{events.length?<><Button secondary disabled={!unread.length} onClick={markRead}><CircleCheck size={16}/>Tout marquer comme lu</Button><ul>{events.map(event=><li key={event.id} className={seen.includes(event.id)?'is-read':''}><Link to={event.route} onClick={()=>setOpen(false)}><b>{event.label}</b><span>{event.detail}</span>{!seen.includes(event.id)&&<small>Non lu</small>}</Link></li>)}</ul></>:<TableEmptyState icon={Bell} title="Aucune notification" description="Aucun événement ne correspond à vos règles, votre périmètre et vos horaires actuels."/>}<Link to="/parametres?section=account" onClick={()=>setOpen(false)}>Mes préférences de notification</Link></div></Drawer>}</>
}
