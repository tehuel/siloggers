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

export interface SyncMembership {
  /** Membership table name (e.g. `"track_members"`, `"vehicle_members"`). */
  table: string;
  /** Foreign key column pointing to the root table's `id` (e.g. `"track_id"`, `"vehicle_id"`). */
  resourceColumn: string;
  /** Column holding the collaborator's username (defaults to `"member_id"`). */
  memberColumn?: string;
}

export interface SyncTable {
  /** SQLite & Dexie table name (e.g. `"vehicles"`, `"refills"`). */
  table: string;
  /**
   * Domain columns in the SQLite table, including `id`,
   * excluding the standard sync columns `updated_at` and `deleted`.
   */
  columns: readonly string[];
  /** Optional parent foreign-key access check enforced on push (and pull when shared). */
  parent?: {
    column: string;
    table: string;
  };
  /** Optional membership table enabling multi-user sharing on this root table and its children. */
  membership?: SyncMembership;
}

export type SyncRow = Record<string, unknown>;

/**
 * Builds prepared SQLite statements for multi-table last-write-wins sync.
 * Tables are upserted in the order provided (put parent tables before children).
 */
export function createServerSync(db: Database, tables: readonly SyncTable[]) {
  const membershipByTable = new Map<string, SyncMembership>();
  for (const spec of tables) {
    if (spec.membership) {
      membershipByTable.set(spec.table, spec.membership);
    }
  }

  const accessClause = (
    rootAlias: string,
    membership: SyncMembership,
    userParam: string
  ) => {
    const memberCol = membership.memberColumn ?? "member_id";
    return `(${rootAlias}.user_id = ${userParam} OR EXISTS (SELECT 1 FROM ${membership.table} _m WHERE _m.${membership.resourceColumn} = ${rootAlias}.id AND _m.${memberCol} = ${userParam} AND _m.deleted = 0))`;
  };

  const prepared = tables.map((spec) => {
    const allCols = [...spec.columns, "updated_at", "deleted"];
    const selectCols = ["user_id", ...allCols];
    const insertCols = ["user_id", ...allCols];
    const placeholders = insertCols.map((c) => `$${c}`).join(", ");
    const updateSet = allCols
      .filter((c) => c !== "id")
      .map((c) => `${c} = excluded.${c}`)
      .join(", ");

    const parentMembership = spec.parent
      ? membershipByTable.get(spec.parent.table)
      : undefined;

    const selectStmt = spec.membership
      ? db.query<SyncRow, { $user_id: string }>(
          `SELECT ${selectCols.join(", ")} FROM ${spec.table}
           WHERE ${accessClause(spec.table, spec.membership, "$user_id")}
           ORDER BY updated_at ASC`
        )
      : spec.parent && parentMembership
        ? db.query<SyncRow, { $user_id: string }>(
            `SELECT ${selectCols.map((c) => `${spec.table}.${c}`).join(", ")}
             FROM ${spec.table}
             JOIN ${spec.parent.table} _p ON _p.id = ${spec.table}.${spec.parent.column}
             WHERE ${accessClause("_p", parentMembership, "$user_id")}
             ORDER BY ${spec.table}.updated_at ASC`
          )
        : db.query<SyncRow, { $user_id: string }>(
            `SELECT ${selectCols.join(", ")} FROM ${spec.table}
             WHERE user_id = $user_id
             ORDER BY updated_at ASC`
          );

    const conflictAccess = spec.membership
      ? accessClause(spec.table, spec.membership, "excluded.user_id")
      : spec.parent && parentMembership
        ? `(${spec.table}.user_id = excluded.user_id OR EXISTS (SELECT 1 FROM ${spec.parent.table} _p WHERE _p.id = ${spec.table}.${spec.parent.column} AND ${accessClause("_p", parentMembership, "excluded.user_id")}))`
        : `${spec.table}.user_id = excluded.user_id`;

    const upsertStmt = db.query(
      `INSERT INTO ${spec.table} (${insertCols.join(", ")})
       VALUES (${placeholders})
       ON CONFLICT(id) DO UPDATE SET ${updateSet}
       WHERE ${conflictAccess}
         AND excluded.updated_at >= ${spec.table}.updated_at`
    );

    const parentCheckStmt = spec.parent
      ? parentMembership
        ? db.query<{ ok: number }, { $parent_id: string; $user_id: string }>(
            `SELECT 1 AS ok FROM ${spec.parent.table}
             WHERE id = $parent_id AND ${accessClause(spec.parent.table, parentMembership, "$user_id")}
             LIMIT 1`
          )
        : db.query<{ ok: number }, { $parent_id: string; $user_id: string }>(
            `SELECT 1 AS ok FROM ${spec.parent.table}
             WHERE id = $parent_id AND user_id = $user_id
             LIMIT 1`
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
              !parentCheckStmt.get({ $parent_id: parentId, $user_id: userId })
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
        result[spec.table] = selectStmt.all({ $user_id: userId });
      }
      return { tables: result, serverTime: Date.now() };
    },
  };
}
