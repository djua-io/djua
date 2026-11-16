import { useState } from 'react'
import { Download } from 'lucide-react'
import type { DocumentTemplate } from '../../domain/settings-catalog'
import { browserStorage } from '../../shared/lib/browser-storage'
import { Button, ExportMenu } from '../../shared/ui'
import { readWorkspaceSettings } from './settings-repository'
import { nextDocumentReference } from './document-numbering'
type DocumentSnapshot={reference:string;title:string;fields:string[];version:number;brand:string;footer:string;data:Record<string,string[][]>}
/** Versioned exports for the operational documents represented by the template editor. */
export function ConfiguredDocumentExport({kind,reference,data}: {kind:DocumentTemplate['kind'];reference:string;data:Record<string,string[][]>}) {
 const key='djua-operational-document-versions-v1',documentKey=kind+':'+reference
 const [snapshot,setSnapshot]=useState(()=>browserStorage.get<Record<string,DocumentSnapshot>>(key,{})[documentKey]),[error,setError]=useState('')
 const prepare=()=>{try{const settings=readWorkspaceSettings(),template=settings.templates.find(t=>t.kind===kind&&t.active&&t.publishedVersion>0);if(!template)throw new Error('Aucun modèle publié et actif pour ce document.');const all=browserStorage.get<Record<string,DocumentSnapshot>>(key,{});const next:DocumentSnapshot={reference:kind==='order'?nextDocumentReference('order',Object.values(all).map(d=>d.reference)):reference,title:template.name,fields:[...template.publishedFields],version:template.publishedVersion,brand:settings.documents.brand,footer:settings.documents.footer,data:structuredClone(data)};browserStorage.set(key,{...all,[documentKey]:next});setSnapshot(next)}catch(cause){setError(cause instanceof Error?cause.message:'Préparation impossible.')}}
 return <div className="configuredDocumentExport">{snapshot?<><small>{snapshot.title} · v{snapshot.version} · {snapshot.reference}</small><ExportMenu title={snapshot.brand+' · '+snapshot.title+' '+snapshot.reference} fileName={snapshot.reference} columns={['Rubrique','Information','Valeur']} rows={[...snapshot.fields.flatMap(field=>(snapshot.data||data)[field]||[]),['Document',snapshot.brand,snapshot.reference],['Note',snapshot.footer,'']]} /></>:<Button secondary onClick={prepare}><Download size={16}/>Préparer {kind==='order'?'le bon de commande':'le document'}</Button>}{error&&<p role="alert">{error}</p>}</div>
}
