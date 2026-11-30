import { useEffect, useState } from 'react'
import { readKits, subscribeToKits, type KitsView } from './kits-repository'

export function useKitsView(actorId: string) {
  const [view, setView] = useState<KitsView>()
  const [error, setError] = useState('')

  useEffect(() => {
    let version = 0
    const refresh = () => {
      const request = ++version
      readKits(actorId).then(next => {
        if (request !== version) return
        setView(next)
        setError('')
      }).catch(() => {
        if (request === version) setError('Le registre des kits est indisponible. Réessayez.')
      })
    }
    refresh()
    const unsubscribe = subscribeToKits(refresh)
    return () => { version++; unsubscribe() }
  }, [actorId])

  return { view, setView, error }
}
