import { commissioningDate, type CommissioningRecord } from './commissioning'

export type OperationalFilters = { province: string; city: string; shopId: string; shopName: string; start: string; end: string }
export type OperationalShop = { id: string; name: string; city: string; province: string }
export const defaultOperationalFilters: OperationalFilters = { province: '', city: '', shopId: '', shopName: '', start: '', end: '' }

const fold = (value: string) => value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function shopsMatchingOperationalFilters<T extends OperationalShop>(shops: T[], filters: Pick<OperationalFilters, 'province' | 'city' | 'shopName'>) {
  const name = fold(filters.shopName)
  return shops.filter(shop => (!filters.province || fold(shop.province) === fold(filters.province))
    && (!filters.city || fold(shop.city) === fold(filters.city))
    && (!name || fold(shop.name).includes(name)))
}

export function operationalLocationOptions(shops: OperationalShop[], field: 'province' | 'city') {
  const options = new Map<string, string>()
  for (const shop of shops) {
    const value = shop[field].trim()
    if (value && !options.has(fold(value))) options.set(fold(value), value)
  }
  return [...options.values()].sort((a, b) => a.localeCompare(b, 'fr'))
}

export function operationalDateKey(at: string | undefined, timeZone: string) {
  if (!at || !Number.isFinite(Date.parse(at))) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(at)) return new Date(at).toISOString().startsWith(at) ? at : ''
  return commissioningDate(at, timeZone)
}

export function commissioningCreationDate(record: Pick<CommissioningRecord, 'history'>, timeZone: string) {
  return operationalDateKey(record.history[0]?.at, timeZone)
}

export function filterOperationalRecords<T>(records: T[], shops: OperationalShop[], filters: OperationalFilters, shopOf: (record: T) => string | undefined, dateOf: (record: T) => string) {
  const { province, city, shopId, shopName, start, end } = filters
  if (!province && !city && !shopId && !shopName.trim() && !start && !end) return records
  const shopIds = province || city || shopId || shopName.trim()
    ? new Set(shopsMatchingOperationalFilters(shops, filters).filter(shop => !shopId || shop.id === shopId).map(shop => shop.id))
    : null
  return records.filter(record => {
    if (shopIds && !shopIds.has(shopOf(record) || '')) return false
    if (!start && !end) return true
    const date = dateOf(record)
    return !!date && (!start || date >= start) && (!end || date <= end)
  })
}
