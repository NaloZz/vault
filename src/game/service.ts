import { eq, and, sql } from 'drizzle-orm';
import { db, type Tx } from '../db/client.js';
import { users, vaults, rooms, dwellers } from '../db/schema.js';
import * as G from './config.js';
import {
  production, settleResources, capacityOf, buildCost, upgradeCost, recruitCost,
  canAfford, pay, workersIn, slotsOf, type Cost,
} from './engine.js';

export class GameError extends Error {
  constructor(public code: string) { super(code); }
}

export interface TgIdentity { id: number; username?: string; first_name?: string }

type Vault = typeof vaults.$inferSelect;
type Room = typeof rooms.$inferSelect;
type Dweller = typeof dwellers.$inferSelect;

interface Snapshot { vault: Vault; rooms: Room[]; dwellers: Dweller[]; perHour: G.Resources }

const randomName = () => {
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  return `${pick(G.NAMES_FIRST)} ${pick(G.NAMES_LAST)}`;
};

const resOf = (v: Vault): G.Resources => ({ caps: v.caps, water: v.water, food: v.food, power: v.power });

// ───────── регистрация ─────────

export async function ensureUser(tg: TgIdentity, refId?: number) {
  return db.transaction(async (tx) => {
    let referredBy: number | null = null;
    if (refId && refId !== tg.id) {
      const [r] = await tx.select({ id: users.id }).from(users).where(eq(users.id, refId));
      if (r) referredBy = r.id;
    }
    const inserted = await tx
      .insert(users)
      .values({ id: tg.id, username: tg.username ?? null, firstName: tg.first_name ?? '', referredBy })
      .onConflictDoNothing()
      .returning({ id: users.id });

    if (inserted.length) {
      await tx.insert(vaults).values({ userId: tg.id, ...G.START_RESOURCES });
      await tx.insert(rooms).values(G.START_ROOMS.map((type) => ({ userId: tg.id, type })));
      await tx.insert(dwellers).values(
        Array.from({ length: G.START_DWELLERS }, () => ({ userId: tg.id, name: randomName() })),
      );
    }
    return { created: inserted.length > 0 };
  });
}

// ───────── загрузка + ленивое начисление ─────────

async function loadSettled(tx: Tx, userId: number, now: Date): Promise<Snapshot> {
  const [vault] = await tx.select().from(vaults).where(eq(vaults.userId, userId)).for('update');
  if (!vault) throw new GameError('no_vault');
  const rs = await tx.select().from(rooms).where(eq(rooms.userId, userId)).orderBy(rooms.id);
  const ds = await tx.select().from(dwellers).where(eq(dwellers.userId, userId)).orderBy(dwellers.id);

  const perHour = production(rs, ds);
  const next = settleResources(resOf(vault), perHour, now.getTime() - vault.settledAt.getTime());
  await tx.update(vaults).set({ ...next, settledAt: now }).where(eq(vaults.userId, userId));
  return { vault: { ...vault, ...next, settledAt: now }, rooms: rs, dwellers: ds, perHour };
}

const saveRes = (tx: Tx, userId: number, res: G.Resources) =>
  tx.update(vaults).set(res).where(eq(vaults.userId, userId));

// ───────── рефералка ─────────

/** Награда за друга выдаётся, когда он реально начал играть (первое действие), а не за клик по ссылке. */
async function activateReferral(tx: Tx, userId: number): Promise<number | null> {
  const [u] = await tx.select().from(users).where(eq(users.id, userId));
  if (!u?.referredBy || u.referralRewarded) return null;

  const claimed = await tx
    .update(users)
    .set({ referralRewarded: true })
    .where(and(eq(users.id, userId), eq(users.referralRewarded, false)))
    .returning({ id: users.id });
  if (!claimed.length) return null;

  await tx.update(vaults)
    .set({ caps: sql`${vaults.caps} + ${G.REFERRAL_INVITEE_CAPS}` })
    .where(eq(vaults.userId, userId));

  const referrerId = u.referredBy;
  await tx.update(vaults)
    .set({
      referralCount: sql`${vaults.referralCount} + 1`,
      caps: sql`${vaults.caps} + ${G.REFERRAL_INVITER_CAPS}`,
    })
    .where(eq(vaults.userId, referrerId));

  const [rv] = await tx.select().from(vaults).where(eq(vaults.userId, referrerId));
  const rrooms = await tx.select().from(rooms).where(eq(rooms.userId, referrerId));
  const rd = await tx.select({ id: dwellers.id }).from(dwellers).where(eq(dwellers.userId, referrerId));
  if (rv && rd.length < capacityOf(rrooms, rv.referralCount)) {
    await tx.insert(dwellers).values({ userId: referrerId, name: randomName() });
  }
  return referrerId;
}

// ───────── view ─────────

const r1 = (n: number) => Math.round(n * 10) / 10;

function toView(s: Snapshot) {
  const owned = (t: string) => s.rooms.filter((r) => r.type === t).length;
  return {
    resources: {
      caps: Math.floor(s.vault.caps), water: Math.floor(s.vault.water),
      food: Math.floor(s.vault.food), power: Math.floor(s.vault.power),
    },
    perHour: { caps: r1(s.perHour.caps), water: r1(s.perHour.water), food: r1(s.perHour.food), power: r1(s.perHour.power) },
    storeLimit: G.STORE_LIMIT,
    capacity: capacityOf(s.rooms, s.vault.referralCount),
    population: s.dwellers.length,
    referral: { count: s.vault.referralCount, cap: G.REFERRAL_CAPACITY_CAP },
    rooms: s.rooms.map((r) => ({
      id: r.id, type: r.type, level: r.level,
      workers: workersIn(r, s.dwellers), slots: slotsOf(r),
      upgradeCost: r.level < G.MAX_LEVEL ? upgradeCost(r.type as G.RoomType, r.level) : null,
    })),
    dwellers: s.dwellers.map((d) => ({ id: d.id, name: d.name, level: d.level, roomId: d.roomId })),
    catalog: (Object.keys(G.ROOM_TYPES) as G.RoomType[]).map((type) => ({
      type, name: G.ROOM_TYPES[type].name, produces: G.ROOM_TYPES[type].produces,
      cost: buildCost(type, owned(type)),
    })),
    recruitCost: recruitCost(s.dwellers.length),
  };
}
export type VaultView = ReturnType<typeof toView>;

export async function readView(userId: number): Promise<VaultView> {
  return db.transaction(async (tx) => toView(await loadSettled(tx, userId, new Date())));
}

// ───────── действия ─────────

async function act(userId: number, fn: (tx: Tx, s: Snapshot) => Promise<void>) {
  return db.transaction(async (tx) => {
    const now = new Date();
    const s = await loadSettled(tx, userId, now);
    await fn(tx, s);
    const rewardedReferrer = await activateReferral(tx, userId);
    const fresh = await loadSettled(tx, userId, now);
    return { view: toView(fresh), rewardedReferrer };
  });
}

function spend(s: Snapshot, cost: Cost): G.Resources {
  const res = resOf(s.vault);
  if (!canAfford(res, cost)) throw new GameError('not_enough_resources');
  return pay(res, cost);
}

export const buildRoom = (userId: number, type: string) =>
  act(userId, async (tx, s) => {
    if (!(type in G.ROOM_TYPES) || type === undefined) throw new GameError('bad_room_type');
    if (s.rooms.length >= G.MAX_ROOMS) throw new GameError('max_rooms');
    const t = type as G.RoomType;
    const cost = buildCost(t, s.rooms.filter((r) => r.type === t).length);
    await saveRes(tx, userId, spend(s, cost));
    await tx.insert(rooms).values({ userId, type: t });
  });

export const upgradeRoom = (userId: number, roomId: number) =>
  act(userId, async (tx, s) => {
    const room = s.rooms.find((r) => r.id === roomId);
    if (!room) throw new GameError('room_not_found');
    if (room.level >= G.MAX_LEVEL) throw new GameError('max_level');
    await saveRes(tx, userId, spend(s, upgradeCost(room.type as G.RoomType, room.level)));
    await tx.update(rooms).set({ level: room.level + 1 }).where(eq(rooms.id, roomId));
  });

export const assignDweller = (userId: number, dwellerId: number, roomId: number | null) =>
  act(userId, async (tx, s) => {
    const d = s.dwellers.find((x) => x.id === dwellerId);
    if (!d) throw new GameError('dweller_not_found');
    if (roomId !== null) {
      const room = s.rooms.find((r) => r.id === roomId);
      if (!room) throw new GameError('room_not_found');
      if (!G.ROOM_TYPES[room.type as G.RoomType]?.produces) throw new GameError('room_has_no_work');
      const others = s.dwellers.filter((x) => x.roomId === roomId && x.id !== dwellerId).length;
      if (others >= slotsOf(room)) throw new GameError('room_full');
    }
    await tx.update(dwellers).set({ roomId }).where(eq(dwellers.id, dwellerId));
  });

export const recruitDweller = (userId: number) =>
  act(userId, async (tx, s) => {
    if (s.dwellers.length >= capacityOf(s.rooms, s.vault.referralCount)) throw new GameError('no_capacity');
    await saveRes(tx, userId, spend(s, recruitCost(s.dwellers.length)));
    await tx.insert(dwellers).values({ userId, name: randomName() });
  });
