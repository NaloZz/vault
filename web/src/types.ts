export type ResKey = 'caps' | 'water' | 'food' | 'power';
export type Res = Record<ResKey, number>;
export type Cost = Partial<Res>;

export interface RoomView {
  id: number; type: string; level: number; workers: number; slots: number; upgradeCost: Cost | null;
}
export interface DwellerView { id: number; name: string; level: number; roomId: number | null }
export interface CatalogItem { type: string; name: string; produces: ResKey | null; cost: Cost }

export interface VaultView {
  resources: Res; perHour: Res; storeLimit: Res;
  capacity: number; population: number;
  referral: { count: number; cap: number };
  rooms: RoomView[]; dwellers: DwellerView[]; catalog: CatalogItem[];
  recruitCost: Cost;
  inviteLink?: string;
}
