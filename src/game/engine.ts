// Чистая игровая логика: без БД, без времени "снаружи" — легко тестировать.
import {
  ROOM_TYPES, RESOURCES, STORE_LIMIT, OFFLINE_CAP_HOURS, BASE_CAPACITY, REFERRAL_CAPACITY_CAP,
  ROOM_SLOTS_PER_LEVEL, BASE_EFFICIENCY, WORKER_BONUS,
  type Resources, type RoomType,
} from './config.js';

export interface RoomLike { id: number; type: string; level: number }
export interface DwellerLike { id: number; roomId: number | null }

export const zero = (): Resources => ({ caps: 0, water: 0, food: 0, power: 0 });

export function workersIn(room: RoomLike, dwellers: DwellerLike[]): number {
  return dwellers.filter((d) => d.roomId === room.id).length;
}

export const slotsOf = (room: RoomLike): number => room.level * ROOM_SLOTS_PER_LEVEL;

/** Производство в час по всему убежищу. */
export function production(rooms: RoomLike[], dwellers: DwellerLike[]): Resources {
  const out = zero();
  for (const r of rooms) {
    const def = ROOM_TYPES[r.type as RoomType];
    if (!def?.produces) continue;
    const w = Math.min(workersIn(r, dwellers), slotsOf(r));
    out[def.produces] += def.rate * r.level * (BASE_EFFICIENCY + WORKER_BONUS * w);
  }
  return out;
}

/** Ленивое начисление: считаем по меткам времени, cron не нужен. */
export function settleResources(res: Resources, perHour: Resources, elapsedMs: number): Resources {
  const hours = Math.max(0, Math.min(elapsedMs / 3_600_000, OFFLINE_CAP_HOURS));
  const next = { ...res };
  for (const k of RESOURCES) {
    if (res[k] >= STORE_LIMIT[k]) continue; // склад полон (или больше за счёт бонусов) — не трогаем
    next[k] = Math.min(res[k] + perHour[k] * hours, STORE_LIMIT[k]);
  }
  return next;
}

export function capacityOf(rooms: RoomLike[], referralCount: number): number {
  const housing = rooms
    .filter((r) => r.type === 'housing')
    .reduce((s, r) => s + r.level * ROOM_TYPES.housing.capacity, 0);
  return BASE_CAPACITY + housing + Math.min(referralCount, REFERRAL_CAPACITY_CAP);
}

export type Cost = Partial<Resources>;

export const buildCost = (type: RoomType, owned: number): Cost => {
  const caps = ROOM_TYPES[type].baseCost * (1 + owned);
  return { caps, power: Math.ceil(caps / 4) };
};

export const upgradeCost = (type: RoomType, level: number): Cost => {
  const caps = ROOM_TYPES[type].baseCost * level * 2;
  return { caps, power: Math.ceil(caps / 4) };
};

export const recruitCost = (population: number): Cost => ({
  food: 30 * Math.max(population, 1),
  water: 30 * Math.max(population, 1),
});

export function canAfford(res: Resources, cost: Cost): boolean {
  return RESOURCES.every((k) => res[k] >= (cost[k] ?? 0));
}

export function pay(res: Resources, cost: Cost): Resources {
  const next = { ...res };
  for (const k of RESOURCES) next[k] -= cost[k] ?? 0;
  return next;
}
