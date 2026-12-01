import { Database, type SQLQueryBindings } from "bun:sqlite";

/**
 * Opens a `bun:sqlite` database with suite conventions:
 * - `:memory:` when `NODE_ENV === "test"`
 * - `DB_PATH` env var override, falling back to `defaultPath`
 * - `DB_WAL=true|1` opt-in WAL mode (defaults to `DELETE`)
 * - `PRAGMA foreign_keys = ON`
 */
export function openDatabase(defaultPath: string): Database {
  const dbPath =
    process.env.NODE_ENV === "test"
      ? ":memory:"
      : process.env.DB_PATH || defaultPath;

  const db = new Database(dbPath, { create: true, strict: true });

  const useWal = ["1", "true"].includes(
    process.env.DB_WAL?.trim().toLowerCase() ?? ""
  );
  db.exec(`PRAGMA journal_mode = ${useWal ? "WAL" : "DELETE"};`);
  db.exec("PRAGMA foreign_keys = ON;");

  return db;
}

export interface SyncTable {
  /** SQLite & Dexie table name (e.g. `"vehicles"`, `"refills"`). */
  table: string;
  /**
   * Domain columns in the SQLite table, including `id`,
   * excluding the standard sync columns `updated_at` and `deleted`.
   */
  columns: readonly string[];
  /** Optional parent foreign-key ownership check enforced on push. */
  parent?: {
    column: string;
    table: string;
  };
}

export type SyncRow = Record<string, unknown>;

/**
 * Builds prepared SQLite statements for multi-table last-write-wins sync.
 * Tables are upserted in the order provided (put parent tables before children).
 */
export function createServerSync(db: Database, tables: readonly SyncTable[]) {
  const prepared = tables.map((spec) => {
    const allCols = [...spec.columns, "updated_at", "deleted"];
    const selectCols = allCols.join(", ");
    const insertCols = ["user_id", ...allCols];
    const placeholders = insertCols.map((c) => `$${c}`).join(", ");
    const updateSet = allCols
      .filter((c) => c !== "id")
      .map((c) => `${c} = excluded.${c}`)
      .join(", ");

    const selectStmt = db.query<SyncRow, [string]>(
      `SELECT ${selectCols} FROM ${spec.table} WHERE user_id = ? ORDER BY updated_at ASC`
    );

    const upsertStmt = db.query(
      `INSERT INTO ${spec.table} (${insertCols.join(", ")})
       VALUES (${placeholders})
       ON CONFLICT(id) DO UPDATE SET ${updateSet}
       WHERE ${spec.table}.user_id = excluded.user_id
         AND excluded.updated_at >= ${spec.table}.updated_at`
    );

    const parentCheckStmt = spec.parent
      ? db.query<{ ok: number }, [string, string]>(
          `SELECT 1 AS ok FROM ${spec.parent.table} WHERE id = ? AND user_id = ? LIMIT 1`
        )
      : null;

    return { spec, selectStmt, upsertStmt, parentCheckStmt };
  });

  const pushTx = db.transaction(
    (userId: string, tablesPayload: Record<string, SyncRow[]>): void => {
      const now = Date.now();
      for (const { spec, upsertStmt, parentCheckStmt } of prepared) {
        const rows = tablesPayload[spec.table];
        if (!Array.isArray(rows) || rows.length === 0) continue;

        for (const rec of rows) {
          if (spec.parent && parentCheckStmt) {
            const parentId = rec[spec.parent.column];
            if (
              typeof parentId !== "string" ||
              !parentCheckStmt.get(parentId, userId)
            ) {
              continue;
            }
          }
          const updatedAt = Number(rec.updated_at) || now;
          const params: Record<string, SQLQueryBindings> = {
            user_id: userId,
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
    }
  );

  return {
    push(userId: string, tablesPayload: Record<string, SyncRow[]>) {
      pushTx(userId, tablesPayload);
    },
    pull(userId: string) {
      const result: Record<string, SyncRow[]> = {};
      for (const { spec, selectStmt } of prepared) {
        result[spec.table] = selectStmt.all(userId);
      }
      return { tables: result, serverTime: Date.now() };
    },
  };
}
