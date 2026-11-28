import { useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Button, Input, Select } from '../../shared/ui'
import { message, type Resource } from './session'

export function Read<T>({source,children}:{source:Resource<T>; children:(data:T)=>ReactNode}) {
  if (source.error) return <div role="alert">{source.error} <Button secondary onClick={source.refresh}>Réessayer</Button></div>
  if (source.data === undefined) return <p role="status">Chargement…</p>
  return <>{children(source.data)}</>
}
export function Action({label,children,save}:{label:string;children?:ReactNode;save:(data:FormData)=>Promise<unknown>}) {
  const [busy,setBusy]=useState(false), [error,setError]=useState(''), [ok,setOk]=useState(false)
  const lock=useRef(false)
  return <form className="liveForm" onChange={()=>{setOk(false);setError('')}} onSubmit={async e=>{
    e.preventDefault()
    if(lock.current) return
    const values=new FormData(e.currentTarget)
    lock.current=true; setBusy(true);setError('');setOk(false)
    try {await save(values);setOk(true)} catch(cause){setError(message(cause))} finally {lock.current=false;setBusy(false)}
  }}><fieldset disabled={busy}>{children}<Button type="submit">{busy?'Enregistrement…':label}</Button></fieldset>
    {error && <p role="alert">{error}</p>}{ok && <small role="status">Enregistré.</small>}</form>
}
export function Field({label,...props}:InputHTMLAttributes<HTMLInputElement> & {label:string;name:string}) {
  return <label>{label}<Input required {...props}/></label>
}
export type Choice={id?:string; name?:string}
export function Options({label,name,options,optional=false,initial}:{label:string;name:string;options:Choice[];optional?:boolean;initial?:string}) {
  return <label>{label}<Select name={name} defaultValue={initial??''} required={!optional}><option value="">Sélectionner…</option>{options.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</Select></label>
}
export const val=(d:FormData,key:string)=>String(d.get(key)??'').trim()
export const num=(d:FormData,key:string)=>Number(val(d,key))
export function Pager({page,total,onChange}:{page:number;total:number;onChange:(p:number)=>void}) {
  return <div className="livePager"><Button secondary disabled={!page} onClick={()=>onChange(page-1)}>Précédent</Button>
    <span>Page {page+1} sur {Math.max(total,1)}</span><Button secondary disabled={page+1>=total} onClick={()=>onChange(page+1)}>Suivant</Button></div>
}
export function Facts({pairs}:{pairs:[string,ReactNode][]}) {
  return <dl className="liveFacts">{pairs.map(([title,value])=><div key={title}><dt>{title}</dt><dd>{value??'—'}</dd></div>)}</dl>
}
