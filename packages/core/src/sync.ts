import type { Table } from "dexie";

export interface SyncRecord {
  id: string;
  updated_at: number;
  deleted: number;
  synced?: number;
}

export type NewRecord<T extends SyncRecord> = Omit<
  T,
  "id" | "updated_at" | "deleted" | "synced"
>;

const LAST_SYNC_KEY = "last_sync";
const USER_KEY = "siloggers_user";

export function getCachedUser(): string | null {
  return localStorage.getItem(USER_KEY) || null;
}

export async function clearLocalSession(
  tables: readonly Table<any, string>[]
): Promise<void> {
  await Promise.all(tables.map((table) => table.clear()));
  localStorage.removeItem(LAST_SYNC_KEY);
  localStorage.removeItem(USER_KEY);
}

/**
 * Checks `/api/me` when online and caches the authenticated username for offline startup.
 * Clears local Dexie tables if the active user changes or the server returns `401`.
 */
export async function syncAuthSession(
  tables: readonly Table<any, string>[],
  endpoint = "/api/me"
): Promise<string | null> {
  const cached = getCachedUser();
  if (!navigator.onLine) return cached;

  try {
    const res = await fetch(endpoint);
    if (res.status === 401) {
      await clearLocalSession(tables);
      return null;
    }
    if (!res.ok) return cached;

    const { user } = (await res.json()) as { user?: string };
    if (!user) {
      await clearLocalSession(tables);
      return null;
    }
    if (cached && cached !== user) {
      await clearLocalSession(tables);
    }
    localStorage.setItem(USER_KEY, user);
    return user;
  } catch {
    return cached;
  }
}

/**
 * Creates a client-side multi-table sync function backed by Dexie.js.
 * Pushes all local rows where `synced === 0` and pulls server updates since `last_sync`
 * in a single `POST` request.
 */
export function createSync(
  tables: readonly Table<any, string>[],
  endpoint = "/api/sync"
): () => Promise<boolean> {
  let isSyncing = false;

  return async function sync(): Promise<boolean> {
    if (!navigator.onLine || isSyncing) return false;
    isSyncing = true;
    try {
      const toPush: Record<string, SyncRecord[]> = {};
      const pushedByTable = new Map<Table<any, string>, SyncRecord[]>();

      for (const table of tables) {
        const rows = (await table
          .where("synced")
          .equals(0)
          .toArray()) as SyncRecord[];
        if (rows.length > 0) {
          toPush[table.name] = rows.map(
            ({ synced: _synced, ...rest }) => rest as SyncRecord
          );
          pushedByTable.set(table, rows);
        }
      }

      const since = Number(localStorage.getItem(LAST_SYNC_KEY) || "0");
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ since, tables: toPush }),
      });
      if (!res.ok) {
        throw new Error(`Sync failed: ${res.status}`);
      }

      for (const [table, rows] of pushedByTable) {
        await table.bulkPut(rows.map((rec) => ({ ...rec, synced: 1 })));
      }

      const payload = (await res.json()) as {
        tables: Record<string, SyncRecord[]>;
        serverTime: number;
      };

      for (const table of tables) {
        const incoming = payload.tables?.[table.name];
        if (Array.isArray(incoming) && incoming.length > 0) {
          await table.bulkPut(incoming.map((rec) => ({ ...rec, synced: 1 })));
        }
      }

      localStorage.setItem(LAST_SYNC_KEY, String(payload.serverTime));
      return true;
    } catch {
      // Keep unsynced records queued in IndexedDB for next attempt
      return false;
    } finally {
      isSyncing = false;
    }
  };
}

export async function saveRecord<T extends SyncRecord>(
  table: Table<T, string>,
  payload: NewRecord<T>,
  id: string = crypto.randomUUID()
): Promise<string> {
  await table.put({
    ...payload,
    id,
    updated_at: Date.now(),
    deleted: 0,
    synced: 0,
  } as T);
  return id;
}

export async function deleteRecord<T extends SyncRecord>(
  table: Table<T, string>,
  id: string
): Promise<void> {
  const existing = await table.get(id);
  if (!existing) return;
  await table.put({
    ...existing,
    deleted: 1,
    updated_at: Date.now(),
    synced: 0,
  });
}
