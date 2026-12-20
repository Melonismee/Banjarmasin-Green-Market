import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { env } from '../config/env';
import * as schema from './schema';

export const sqlClient = postgres(env.DATABASE_URL, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
  prepare: true,
});

export const db = drizzle(sqlClient, { schema });

export type Database = typeof db;

export async function checkDatabaseConnection(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const startedAt = performance.now();
  try {
    await sqlClient`SELECT 1`;
    return {
      ok: true,
      latencyMs: Math.round(performance.now() - startedAt),
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - startedAt),
      error: err instanceof Error ? err.message : 'Gagal terhubung ke database PostgreSQL.',
    };
  }
}

export async function closeDatabaseConnection(): Promise<void> {
  await sqlClient.end({ timeout: 5 });
}
