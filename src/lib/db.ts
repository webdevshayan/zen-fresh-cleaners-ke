import { createClient, type Client, type InValue } from "@libsql/client";

import { SCHEMA_SQL } from "./schema";

// Lazy singleton: creating the client at module scope would open a DB connection
// during `next build` page-data collection, which must never touch the database.
let _db: Client | null = null;

export function getDb(): Client {
  if (!_db) {
    const url = process.env.DATABASE_URL || "file:local.db";
    _db = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  }
  return _db;
}

type ResultSetLike = {
  columns: string[];
  columnTypes: string[];
  rows: Record<string, unknown>[];
  rowsAffected: number;
  lastInsertRowid: number | bigint | undefined;
};

export const db = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  execute: (...args: any[]) => (getDb().execute as (...a: any[]) => Promise<ResultSetLike>)(...args),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  executeMultiple: (...args: any[]) => (getDb().executeMultiple as (...a: any[]) => Promise<void>)(...args),
};

let schemaReady: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      await db.executeMultiple(SCHEMA_SQL);
      // Single-admin seeding from env (idempotent).
      const adminUser = process.env.ADMIN_USERNAME || "admin";
      const adminPass = process.env.ADMIN_PASSWORD;
      if (adminPass) {
        const { hashPassword } = await import("./pw");
        const existing = await db.execute({
          sql: "SELECT id FROM admin_users WHERE username = ?",
          args: [adminUser],
        });
        if (existing.rows.length === 0) {
          await db.execute({
            sql: "INSERT INTO admin_users (username, name, password_hash) VALUES (?, ?, ?)",
            args: [adminUser, process.env.ADMIN_NAME || "Owner", hashPassword(adminPass)],
          });
        }
      }
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}

export async function all<T = Record<string, unknown>>(
  sql: string,
  args: InValue[] = [],
): Promise<T[]> {
  await ensureSchema();
  const res = await db.execute({ sql, args });
  return res.rows as unknown as T[];
}

export async function one<T = Record<string, unknown>>(
  sql: string,
  args: InValue[] = [],
): Promise<T | null> {
  const rows = await all<T>(sql, args);
  return rows[0] ?? null;
}

export async function run(sql: string, args: InValue[] = []): Promise<{ lastInsertRowid: number | bigint }> {
  await ensureSchema();
  const res = await db.execute({ sql, args });
  return { lastInsertRowid: Number(res.lastInsertRowid ?? 0) };
}
