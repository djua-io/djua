import type { ReportShop } from '../../domain/report-access'

/** Shared demo directory; reports never infer a shop from a customer's commune. */
export const shopDirectory: (ReportShop & { manager: string; commercials: number; technicians: number })[] = [
  { id: 'shop-gombe', organizationId: 'orange-cd', name: 'Shop Gombe', city: 'Kinshasa', province: 'Kinshasa', manager: 'Jean Mulumba', commercials: 6, technicians: 4 },
  { id: 'shop-limete', organizationId: 'orange-cd', name: 'Shop Limete', city: 'Kinshasa', province: 'Kinshasa', manager: 'Aline Banza', commercials: 4, technicians: 3 },
  { id: 'shop-matete', organizationId: 'orange-cd', name: 'Shop Matete', city: 'Kinshasa', province: 'Kinshasa', manager: 'Patrick Nsakala', commercials: 3, technicians: 2 },
  { id: 'shop-kisangani', organizationId: 'orange-cd', name: 'Shop Kisangani', city: 'Kisangani', province: 'Tshopo', manager: 'Grace Mputu', commercials: 5, technicians: 3 },
]
