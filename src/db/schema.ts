import {
  pgTable, bigint, text, integer, doublePrecision, timestamp, boolean, serial, primaryKey, index,
} from 'drizzle-orm/pg-core';

const tgId = (name: string) => bigint(name, { mode: 'number' });

export const users = pgTable('users', {
  id: tgId('id').primaryKey(), // Telegram user id
  username: text('username'),
  firstName: text('first_name').notNull().default(''),
  referredBy: tgId('referred_by'),
  referralRewarded: boolean('referral_rewarded').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const vaults = pgTable('vaults', {
  userId: tgId('user_id').primaryKey().references(() => users.id),
  caps: doublePrecision('caps').notNull().default(200),
  water: doublePrecision('water').notNull().default(100),
  food: doublePrecision('food').notNull().default(100),
  power: doublePrecision('power').notNull().default(100),
  referralCount: integer('referral_count').notNull().default(0),
  settledAt: timestamp('settled_at', { withTimezone: true }).notNull().defaultNow(),
});

export const rooms = pgTable('rooms', {
  id: serial('id').primaryKey(),
  userId: tgId('user_id').notNull().references(() => users.id),
  type: text('type').notNull(),
  level: integer('level').notNull().default(1),
}, (t) => [index('rooms_user_idx').on(t.userId)]);

export const dwellers = pgTable('dwellers', {
  id: serial('id').primaryKey(),
  userId: tgId('user_id').notNull().references(() => users.id),
  name: text('name').notNull(),
  level: integer('level').notNull().default(1),
  roomId: integer('room_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('dwellers_user_idx').on(t.userId)]);

// Задел под торговлю между игроками (логика будет следующим шагом)
export const inventory = pgTable('inventory', {
  userId: tgId('user_id').notNull().references(() => users.id),
  itemKey: text('item_key').notNull(),
  qty: integer('qty').notNull().default(0),
}, (t) => [primaryKey({ columns: [t.userId, t.itemKey] })]);

export const listings = pgTable('listings', {
  id: serial('id').primaryKey(),
  sellerId: tgId('seller_id').notNull().references(() => users.id),
  itemKey: text('item_key').notNull(),
  qty: integer('qty').notNull(),
  priceCaps: integer('price_caps').notNull(),
  status: text('status').notNull().default('open'), // open | sold | cancelled
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('listings_status_idx').on(t.status)]);
