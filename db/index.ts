import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const g = globalThis as any;
// Neon suspends idle databases and closes idle connections, so keep connections short-lived and
// retry once when a connection was cut ("Connection terminated unexpectedly").
const pool: Pool = g.__orbitPool || new Pool({
  connectionString: process.env.DATABASE_URL, max: 5,
  keepAlive: true, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 20_000, statement_timeout: 25_000, query_timeout: 28_000, idle_in_transaction_session_timeout: 30_000,
});
pool.on('error', (e) => console.warn('[pg] idle client error:', e.message));
const q0 = pool.query.bind(pool) as any;
(pool as any).query = async (...a: any[]) => { try { return await q0(...a); } catch (e: any) { if (/terminated|ECONNRESET|timeout/i.test(String(e?.message))) return await q0(...a); throw e; } };
if (process.env.NODE_ENV !== 'production') g.__orbitPool = pool;
export const db = drizzle(pool, { schema });
export { pool };
export * as t from './schema';
