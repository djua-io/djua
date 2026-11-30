import { identityName } from '../../domain/identity-access'
import { applyKitCommand, canOpenKits, kitComponentFromText, kitsForScope, type Kit, type KitCommand, type KitComponent, type KitsScope, type KitsState } from '../../domain/kits'
import { isDemoWorkspace, workspaceActor, workspaceShops } from '../access/workspace'
import { demoKitPaymentPlan, initialKits } from './kit-fixtures'

const storeName = 'organizations'
const updateEvent = 'djua-kits-changed'
let database: Promise<IDBDatabase> | undefined
let channel: BroadcastChannel | undefined

type StoredKit = Omit<Kit, 'contents'> & { contents: (KitComponent | string)[] }
type StoredState = Omit<KitsState, 'kits'> & { kits: StoredKit[] }

function restoreKitState(state: StoredState, demo: boolean): KitsState {
  return {
    ...state,
    kits: state.kits.map(kit => ({
      ...kit, contents: kit.contents.map(part => typeof part === 'string' ? kitComponentFromText(part) : part),
      paymentPlan: demo && kit.paymentPlan === undefined ? demoKitPaymentPlan(kit) : kit.paymentPlan,
    })),
  }
}

function changeChannel() {
  if (!channel && typeof BroadcastChannel !== 'undefined') channel = new BroadcastChannel(updateEvent)
  return channel
}

function openKitsDatabase() {
  if (database) return database
  database = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('djua-kits', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const result = request.result
      result.onversionchange = () => { result.close(); database = undefined }
      resolve(result)
    }
  }).catch((error: unknown) => {
    database = undefined
    throw error
  })
  return database
}

function sessionScope(actorId: string) {
  const actor = workspaceActor()
  if (!actor?.organizationId || actor.id !== actorId || !canOpenKits(actor.role)) throw new Error('Votre accès aux kits a changé.')
  const shops = workspaceShops(actor, true)
  const scope: KitsScope = {
    actorId: actor.id, actorName: identityName(actor), role: actor.role,
    shopIds: shops.map(shop => shop.id), activeShopIds: shops.filter(shop => shop.active).map(shop => shop.id),
  }
  return { organizationId: actor.organizationId, demo: isDemoWorkspace(actor), scope }
}

async function transact<T>(actorId: string, mode: IDBTransactionMode, operate: (state: KitsState, scope: KitsScope, put: (state: KitsState) => void) => T) {
  const { organizationId } = sessionScope(actorId)
  const db = await openKitsDatabase()
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(storeName, mode)
    const store = transaction.objectStore(storeName)
    let result: T
    let failure: unknown
    const request = store.get(organizationId)
    request.onsuccess = () => {
      try {
        const current = sessionScope(actorId)
        if (current.organizationId !== organizationId) throw new Error('L’organisation active a changé.')
        const stored = request.result as StoredState | undefined
        const state = stored ? restoreKitState(stored, current.demo) : initialKits(current.demo)
        result = operate(state, current.scope, next => store.put(next, organizationId))
      } catch (error) {
        failure = error
        transaction.abort()
      }
    }
    transaction.oncomplete = () => resolve(result)
    transaction.onabort = () => reject(failure ?? transaction.error ?? new Error('Le registre des kits est indisponible.'))
  })
}

export type KitsView = ReturnType<typeof kitsForScope>

export function readKits(actorId: string) {
  return transact(actorId, 'readonly', kitsForScope)
}

export async function saveKitCommand(actorId: string, command: KitCommand, commandId: string) {
  const result = await transact(actorId, 'readwrite', (state, scope, put) => {
    const next = applyKitCommand(state, scope, command, commandId, new Date().toISOString())
    if (next !== state) put(next)
    return kitsForScope(next, scope)
  })
  window.dispatchEvent(new Event(updateEvent))
  changeChannel()?.postMessage(null)
  return result
}

export function subscribeToKits(callback: () => void) {
  const updates = changeChannel()
  updates?.addEventListener('message', callback)
  window.addEventListener(updateEvent, callback)
  window.addEventListener('focus', callback)
  return () => {
    updates?.removeEventListener('message', callback)
    window.removeEventListener(updateEvent, callback)
    window.removeEventListener('focus', callback)
  }
}
