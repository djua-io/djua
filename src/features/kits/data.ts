import { readKits } from './kits-repository'
import { useKitsView } from './useKitsView'

export { subscribeToKits } from './kits-repository'

export async function readKitSales(actorId: string) {
  return (await readKits(actorId)).sales
}

export function useKitSales(actorId: string) {
  const { view, error } = useKitsView(actorId)
  return { sales: view?.sales, error }
}
