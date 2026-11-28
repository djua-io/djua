import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createDjuaClient, DjuaApiError, type Workspace } from '../../shared/api/client'

export const client = createDjuaClient({
  baseUrl: import.meta.env.VITE_DJUA_API_URL || window.location.origin,
  onUnauthorized: () => window.dispatchEvent(new Event('djua-session-expired')),
})
export const api = client.api
export const Identity = createContext<Workspace | null>(null)
export function useIdentity() {
  const scope = useContext(Identity)
  if (!scope) throw new Error('Connectez-vous pour continuer.')
  return scope
}
export function message(error: unknown) {
  if (error instanceof DjuaApiError) {
    const fields = Object.entries(error.fieldErrors).map(([k,v]) => k + ' · ' + v)
    if (fields.length) return fields.join(' · ')
    if (error.status === 401) return 'Connexion refusée ou session expirée.'
    if (error.status === 403) return 'Cette action est réservée à un autre rôle.'
    if (error.status === 404) return 'Ce dossier est indisponible dans votre périmètre.'
    return error.message
  }
  return error instanceof TypeError ? 'Serveur inaccessible. Vérifiez la connexion puis réessayez.' : error instanceof Error ? error.message : 'Échec de la demande.'
}
export function required<T>(value: T | undefined): T {
  if (value == null) throw new Error('La réponse du serveur est incomplète.')
  return value
}
export function useRead<T>(key: string, read: (signal: AbortSignal) => Promise<T>) {
  const loader = useRef(read)
  loader.current = read
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{key:string; data?:T; error?:string}>()
  const revision = key + '|' + version
  useEffect(() => {
    const controller = new AbortController()
    loader.current(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({key:revision,data})
    }, e => { if (!controller.signal.aborted) setResult({key:revision,error:message(e)}) })
    return () => controller.abort()
  }, [revision])
  return { data: result?.key === revision ? result.data : undefined, error: result?.key === revision ? result.error : undefined,
    refresh: () => setVersion(v => v+1) }
}
export type Resource<T> = ReturnType<typeof useRead<T>>
export const money = (value?:number, currency='USD') => value == null ? '—' : new Intl.NumberFormat('fr-CD',{style:'currency',currency}).format(value)
export const formatDate = (value?:string) => value ? new Date(value.length === 10 ? value+'T12:00:00Z' : value).toLocaleDateString('fr-FR', {timeZone:'Africa/Kinshasa'}) : '—'
