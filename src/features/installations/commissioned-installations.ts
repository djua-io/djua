import type { CommissionedInstallation } from '../../domain/commissioned-installations'
import { browserStorage } from '../../shared/lib/browser-storage'
import { installationRecords } from './installation-records'

const key = 'djua-commissioned-installations-v1'
export const readCommissionedInstallations = () => browserStorage.get<CommissionedInstallation[]>(key, [])
export const saveCommissionedInstallations = (records: CommissionedInstallation[]) => browserStorage.set(key, records)
export const findCommissionedInstallation = (id: string) => readCommissionedInstallations().find(record => record.summary.id === id)
export const readInstallationRecords = () => [...readCommissionedInstallations().map(record => record.summary).filter(record => !installationRecords.some(existing => existing.id === record.id)), ...installationRecords]
