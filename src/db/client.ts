import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema.js';
import { env } from '../env.js';

// prepare:false — чтобы работало через пулеры (Neon/pgbouncer в transaction mode).
// На serverless одно соединение на инстанс, на обычном Node — пул.
const sql = postgres(env.DATABASE_URL, {
  max: process.env.VERCEL ? 1 : 10,
  prepare: false,
});

export const db = drizzle(sql, { schema });
export type DB = typeof db;
export type Tx = Parameters<Parameters<DB['transaction']>[0]>[0];
