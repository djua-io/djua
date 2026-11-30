import { readKits } from './kits-repository'

export { subscribeToKits } from './kits-repository'

export async function readKitSales(actorId: string) {
  return (await readKits(actorId)).sales
}
