import type { Table } from "dexie";

export interface SyncRecord {
  id: string;
  user_id?: string;
  updated_at: number;
  deleted: number;
  synced?: number;
}

export type NewRecord<T extends SyncRecord> = Omit<
  T,
  "id" | "user_id" | "updated_at" | "deleted" | "synced"
>;

const USER_KEY = "siloggers_user";

function isAuthRedirect(res: Response): boolean {
  return (
    res.type === "opaqueredirect" ||
    (res.status >= 300 && res.status < 400)
  );
}

// Navigating to /api/login bypasses the PWA service worker so the auth proxy's 302 reaches the browser.
function redirectToLogin(): void {
  if (typeof window !== "undefined") {
    window.location.assign("/api/login");
  }
}

export function getCachedUser(): string | null {
  return localStorage.getItem(USER_KEY) || null;
}

export async function clearLocalSession(
  tables: readonly Table<any, string>[]
): Promise<void> {
  await Promise.all(tables.map((table) => table.clear()));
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
    const res = await fetch(endpoint, { redirect: "manual" });
    if (isAuthRedirect(res)) {
      redirectToLogin();
      return cached;
    }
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
 * Pushes all local rows where `synced === 0` and pulls all server rows
 * for the authenticated user in a single `POST` request.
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

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tables: toPush }),
        redirect: "manual",
      });
      if (isAuthRedirect(res)) {
        redirectToLogin();
        return false;
      }
      if (!res.ok) {
        throw new Error(`Sync failed: ${res.status}`);
      }

      for (const [table, rows] of pushedByTable) {
        const currentRows = (await table.bulkGet(
          rows.map((rec) => rec.id)
        )) as Array<SyncRecord | undefined>;
        const stillMatching: SyncRecord[] = [];
        for (let i = 0; i < rows.length; i++) {
          const pushed = rows[i]!;
          const current = currentRows[i];
          if (current && current.updated_at === pushed.updated_at) {
            stillMatching.push({ ...current, synced: 1 });
          }
        }
        if (stillMatching.length > 0) {
          await table.bulkPut(stillMatching);
        }
      }

      const payload = (await res.json()) as {
        tables: Record<string, SyncRecord[]>;
      };

      for (const table of tables) {
        const incoming = payload.tables?.[table.name];
        if (!Array.isArray(incoming)) continue;

        const incomingIds = new Set(incoming.map((rec) => rec.id));
        if (incoming.length > 0) {
          const currentRows = (await table.bulkGet(
            incoming.map((rec) => rec.id)
          )) as Array<SyncRecord | undefined>;
          const toPut: SyncRecord[] = [];
          for (let i = 0; i < incoming.length; i++) {
            const remote = incoming[i]!;
            const local = currentRows[i];
            const shouldApply =
              !local ||
              (local.synced === 1
                ? local.updated_at !== remote.updated_at ||
                  local.deleted !== remote.deleted ||
                  local.user_id !== remote.user_id
                : remote.updated_at > local.updated_at);
            if (shouldApply) {
              toPut.push({ ...remote, synced: 1 });
            }
          }
          if (toPut.length > 0) {
            await table.bulkPut(toPut);
          }
        }

        const syncedLocal = (await table
          .where("synced")
          .equals(1)
          .toArray()) as SyncRecord[];
        const staleIds = syncedLocal
          .filter((row) => !incomingIds.has(row.id))
          .map((row) => row.id);
        if (staleIds.length > 0) {
          await table.bulkDelete(staleIds);
        }
      }

      return true;
    } catch {
      // Keep unsynced records queued in IndexedDB for next attempt
      return false;
    } finally {
      isSyncing = false;
    }
  };
}

/**
 * Formats a `Date` or ISO date string for `<input type="datetime-local">` in local time.
 */
export function toLocalDatetimeInputValue(raw?: string | Date): string {
  const parsed =
    raw instanceof Date ? raw : raw ? new Date(raw) : new Date();
  const date = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

/**
 * Generates a RFC 4122 v4 UUID. Falls back to `crypto.getRandomValues` when
 * `crypto.randomUUID` is unavailable (e.g. non-secure HTTP origins like `0.0.0.0` or LAN IPs).
 */
export function generateId(): string {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export async function saveRecord<T extends SyncRecord>(
  table: Table<T, string>,
  payload: NewRecord<T>,
  id?: string
): Promise<T> {
  const recordId = id ?? generateId();
  const existing = id ? await table.get(recordId) : undefined;
  const userId = existing?.user_id ?? getCachedUser() ?? undefined;
  const record = {
    ...payload,
    ...(userId ? { user_id: userId } : {}),
    id: recordId,
    updated_at: Date.now(),
    deleted: 0,
    synced: 0,
  } as T;
  await table.put(record);
  return record;
}

export async function softDeleteRecords<T extends SyncRecord>(
  table: Table<T, string>,
  records: readonly T[],
  updatedAt: number
): Promise<void> {
  if (records.length === 0) return;
  await table.bulkPut(
    records.map((record) => ({
      ...record,
      deleted: 1,
      updated_at: updatedAt,
      synced: 0,
    }))
  );
}

export async function deleteRecord<T extends SyncRecord>(
  table: Table<T, string>,
  id: string
): Promise<boolean> {
  const existing = await table.get(id);
  if (!existing || existing.deleted === 1) return false;
  await softDeleteRecords(table, [existing], Date.now());
  return true;
}
