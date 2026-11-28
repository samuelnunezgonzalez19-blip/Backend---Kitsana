import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { env } from './env';

const isLocalhost =
  env.databaseUrl.includes('localhost') || env.databaseUrl.includes('127.0.0.1');

export const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: isLocalhost ? false : { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 20_000, // margen para que Neon despierte tras estar suspendido
});

pool.on('error', (err) => {
  console.error('[DB] Error inesperado en el pool de PostgreSQL (Neon):', err);
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function verifyDatabaseConnection(): Promise<void> {
  const res = await pool.query<{ now: string; db: string }>(
    'SELECT now()::text AS now, current_database() AS db'
  );
  console.log(
    `[DB] Conectado a Neon (${res.rows[0].db}) - Hora servidor: ${res.rows[0].now}`
  );
}
