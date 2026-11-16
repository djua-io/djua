export type FieldSkill = 'installation' | 'production' | 'consumption' | 'communication' | 'integrity'
export type FieldTechnician = { id: string; name: string; zones: string[]; skills: FieldSkill[]; available: boolean; shopId?: string; photo?: string }
export type OperationsHistoryEntry = { at: string; action: string; author: string }
export type OperationEvidence = { id: string; name: string; dataUrl: string }

export function validCoordinates(latitude: string, longitude: string) {
  return latitude.trim() !== '' && longitude.trim() !== '' && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude)) && Math.abs(Number(latitude)) <= 90 && Math.abs(Number(longitude)) <= 180
}
