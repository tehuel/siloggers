import { Database, type SQLQueryBindings } from "bun:sqlite";

export interface OpenDatabaseOptions {
  defaultPath: string;
}

/**
 * Opens a `bun:sqlite` database with suite conventions:
 * - `:memory:` when `NODE_ENV === "test"`
 * - `DB_PATH` env var override, falling back to `defaultPath`
 * - `DB_WAL=true|1` opt-in WAL mode (defaults to `DELETE`)
 * - `PRAGMA foreign_keys = ON`
 */
export function openDatabase(options: OpenDatabaseOptions): Database {
  const dbPath =
    process.env.NODE_ENV === "test"
      ? ":memory:"
      : process.env.DB_PATH || options.defaultPath;

  const db = new Database(dbPath, { create: true, strict: true });

  const useWal = ["1", "true"].includes(
    process.env.DB_WAL?.trim().toLowerCase() ?? ""
  );
  db.exec(`PRAGMA journal_mode = ${useWal ? "WAL" : "DELETE"};`);
  db.exec("PRAGMA foreign_keys = ON;");

  return db;
}

export interface SyncTableConfig {
  /** Payload key used in `/api/sync` JSON (e.g. `"vehicles"`, `"fuelLogs"`). */
  key: string;
  /** SQLite table name (e.g. `"vehicles"`, `"fuel_logs"`). */
  table: string;
  /**
   * Domain columns in the SQLite table, including `id`,
   * excluding the standard sync columns `updated_at` and `deleted`.
   */
  columns: readonly string[];
}

export type SyncRow = Record<string, unknown>;

export interface RelationalSyncEngine {
  push(tablesPayload: Record<string, SyncRow[]>): number;
  pull(since: number): { tables: Record<string, SyncRow[]>; serverTime: number };
}

/**
 * Builds prepared SQLite statements for multi-table last-write-wins sync.
 * Tables are upserted in the order provided (put parent tables before children).
 */
export function createRelationalSync(
  db: Database,
  tables: readonly SyncTableConfig[]
): RelationalSyncEngine {
  const prepared = tables.map((spec) => {
    const allCols = [...spec.columns, "updated_at", "deleted"];
    const selectCols = allCols.join(", ");
    const placeholders = allCols.map((c) => `$${c}`).join(", ");
    const updateSet = allCols
      .filter((c) => c !== "id")
      .map((c) => `${c} = excluded.${c}`)
      .join(", ");

    const selectStmt = db.query<SyncRow, [number]>(
      `SELECT ${selectCols} FROM ${spec.table} WHERE updated_at > ? ORDER BY updated_at ASC`
    );

    const upsertStmt = db.query(
      `INSERT INTO ${spec.table} (${selectCols})
       VALUES (${placeholders})
       ON CONFLICT(id) DO UPDATE SET ${updateSet}
       WHERE excluded.updated_at >= ${spec.table}.updated_at`
    );

    return { spec, selectStmt, upsertStmt };
  });

  const pushTx = db.transaction(
    (tablesPayload: Record<string, SyncRow[]>): number => {
      const now = Date.now();
      for (const { spec, upsertStmt } of prepared) {
        const rows = tablesPayload[spec.key];
        if (!Array.isArray(rows) || rows.length === 0) continue;

        for (const rec of rows) {
          const updatedAt = Math.max(Number(rec.updated_at) || now, now);
          const params: Record<string, SQLQueryBindings> = {
            updated_at: updatedAt,
            deleted: rec.deleted ? 1 : 0,
          };
          for (const col of spec.columns) {
            const val = rec[col];
            params[col] = (val === undefined ? null : val) as SQLQueryBindings;
          }
          // @types/bun constrains Statement.run() to SQLQueryBindings[] unless passed an inline object literal
          upsertStmt.run(params as unknown as SQLQueryBindings);
        }
      }
      return now;
    }
  );

  return {
    push(tablesPayload) {
      return pushTx(tablesPayload);
    },
    pull(since) {
      const result: Record<string, SyncRow[]> = {};
      for (const { spec, selectStmt } of prepared) {
        result[spec.key] = selectStmt.all(since);
      }
      return { tables: result, serverTime: Date.now() };
    },
  };
}
