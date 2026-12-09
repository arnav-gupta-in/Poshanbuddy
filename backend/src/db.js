// PostgreSQL connection pool (works with Supabase's Postgres or any Postgres).
import pg from 'pg';
import { config } from './config.js';

// Return DATE columns as plain 'YYYY-MM-DD' strings (avoids timezone shifts).
pg.types.setTypeParser(1082, (v) => v);

const isLocal = /(localhost|127\.0\.0\.1)/.test(config.databaseUrl);

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  // Supabase requires SSL. Set PGSSL=disable to turn it off for a local DB.
  ssl: isLocal || process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
});

export const query = (text, params) => pool.query(text, params);

/** Run `fn(client)` inside a transaction; rolls back on any error. */
export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** "Today" as YYYY-MM-DD in the app timezone. */
export async function todayStr(client = pool) {
  const { rows } = await client.query(`SELECT (now() AT TIME ZONE $1)::date::text AS d`, [config.appTz]);
  return rows[0].d;
}
