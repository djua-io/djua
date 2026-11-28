import type { components } from './schema.js';

/** UI labels stay in the frontend. Backend IDs remain UUIDs; references are display-only. */
export const roles = { ADMIN: 'admin', SHOP_MANAGER: 'shop-admin', SALES: 'sales', TECHNICIAN: 'technician', PLATFORM_ADMIN: 'platform-admin' } as const;
export const quoteLabels = { DRAFT: 'Brouillon', FINALIZED: 'Finalisé', SHARED: 'Partagé', ACCEPTED: 'Accepté', REFUSED: 'Refusé', EXPIRED: 'Expiré' } as const;
export const commissioningLabels = { TO_PLAN: 'À planifier', PLANNED: 'Planifiée', OVERDUE: 'En retard', COMPLETED: 'Terminée' } as const;
export const ticketLabels = { NEW: 'Nouveau', TO_QUALIFY: 'À qualifier', ASSIGNED: 'Affecté', AWAITING_CONTACT: 'En attente de contact', SCHEDULED: 'Intervention planifiée', IN_PROGRESS: 'En cours', ON_HOLD: 'En attente', RESOLVED: 'Résolu', CLOSED: 'Clôturé' } as const;
export const priorityLabels = { CRITICAL: 'Critique', HIGH: 'Haute', NORMAL: 'Normale' } as const;
export const categoryLabels = { PANEL: 'Panneaux solaires', BATTERY: 'Batteries', INVERTER: 'Onduleurs', ACCESSORY: 'Accessoires' } as const;

/** Structural equivalent of the existing domain/sizing-customer.ts input; no React/storage imports. */
export type CustomerForm = {
  firstName: string; lastName: string; postName?: string; phone: string; email?: string;
  commune?: string; neighborhood?: string; address: string;
  budget?: { amount: number; frequency: 'monthly' | 'total' };
  location?: { lat: number; lng: number };
};
export function customerPayload(input: CustomerForm, options: { shopId?: string; siteType?: 'HOME' | 'RESIDENCE' | 'BUSINESS' } = {}): components['schemas']['CustomerCreate'] {
  if (input.budget && input.budget.frequency !== 'monthly') throw new Error('Only a monthly budget is currently supported');
  return {
    name: [input.firstName, input.lastName, input.postName].map(value => value?.trim()).filter(Boolean).join(' '),
    firstName: input.firstName.trim(), lastName: input.lastName.trim(), postName: input.postName?.trim(),
    phone: input.phone.trim(), email: input.email?.trim() || undefined,
    address: input.address.trim(), zone: input.commune?.trim() || '',
    commune: input.commune, neighborhood: input.neighborhood,
    monthlyBudget: input.budget?.amount, latitude: input.location?.lat, longitude: input.location?.lng,
    shopId: options.shopId, siteType: options.siteType,
  };
}

export function sizingPayload(customerId: string, appliances: ReadonlyArray<{ name: string; watts: number; hours: number; quantity: number }>): components['schemas']['SizingRequest'] {
  return { customerId, loads: appliances.map(({ name, watts, hours, quantity }) => ({ name, watts, hours, quantity })) };
}

export function completionPayload(input: {
  latitude: string; longitude: string; hasBox: boolean; boxId: string; checks: string[];
  workflow?: { finalConfirmed: boolean };
}): components['schemas']['CommissioningComplete'] {
  const latitude = input.latitude.trim() ? Number(input.latitude) : NaN;
  const longitude = input.longitude.trim() ? Number(input.longitude) : NaN;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error('Valid GPS coordinates are required');
  if (input.hasBox && !input.boxId.trim()) throw new Error('Provide the associated box ID');
  return {
    latitude, longitude, boxId: input.hasBox ? input.boxId.trim() : undefined,
    equipmentChecked: input.checks.includes('equipment'), testsPassed: input.checks.includes('tests'),
    customerHandover: input.checks.includes('handover'), recordComplete: input.checks.includes('record'),
    finalConfirmed: input.workflow?.finalConfirmed === true,
  };
}
