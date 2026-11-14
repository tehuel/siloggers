import type { Table } from "dexie";

export interface SyncableRecord {
  id: string;
  updated_at: number;
  deleted: number;
  synced?: number;
}

export interface DexieSyncTable {
  /** Key matching `SyncTableConfig.key` on the server. */
  key: string;
  table: Table<SyncableRecord, string>;
}

export interface SyncEngineOptions {
  /** Ordered parent-before-child tables. */
  tables: readonly DexieSyncTable[];
  /** `localStorage` key storing the last synced server timestamp. */
  lastSyncKey: string;
  /** Sync endpoint path (defaults to `"/api/sync"`). */
  endpoint?: string;
}

export interface SyncEngine {
  sync(): Promise<boolean>;
}

/**
 * Creates a client-side multi-table sync engine backed by Dexie.js.
 * Pushes all local rows where `synced === 0`, then pulls server updates since `lastSyncKey`.
 */
export function createDexieSyncEngine(options: SyncEngineOptions): SyncEngine {
  const endpoint = options.endpoint ?? "/api/sync";
  let isSyncing = false;

  return {
    async sync(): Promise<boolean> {
      if (!navigator.onLine || isSyncing) return false;
      isSyncing = true;
      try {
        const toPush: Record<string, SyncableRecord[]> = {};
        const pushedByKey = new Map<string, SyncableRecord[]>();
        let hasUnsynced = false;

        for (const { key, table } of options.tables) {
          const rows = await table.where("synced").equals(0).toArray();
          if (rows.length > 0) {
            hasUnsynced = true;
            toPush[key] = rows.map(({ synced: _synced, ...rest }) => rest as SyncableRecord);
            pushedByKey.set(key, rows);
          }
        }

        if (hasUnsynced) {
          const pushRes = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tables: toPush }),
          });
          if (!pushRes.ok) {
            throw new Error(`Sync push failed: ${pushRes.status}`);
          }

          for (const { key, table } of options.tables) {
            const rows = pushedByKey.get(key);
            if (rows && rows.length > 0) {
              await table.bulkPut(rows.map((rec) => ({ ...rec, synced: 1 })));
            }
          }
        }

        const since = Number(localStorage.getItem(options.lastSyncKey) || "0");
        const pullRes = await fetch(`${endpoint}?since=${since}`);
        if (!pullRes.ok) {
          throw new Error(`Sync pull failed: ${pullRes.status}`);
        }

        const payload = (await pullRes.json()) as {
          tables: Record<string, SyncableRecord[]>;
          serverTime: number;
        };

        for (const { key, table } of options.tables) {
          const incoming = payload.tables?.[key];
          if (Array.isArray(incoming) && incoming.length > 0) {
            await table.bulkPut(incoming.map((rec) => ({ ...rec, synced: 1 })));
          }
        }

        localStorage.setItem(options.lastSyncKey, String(payload.serverTime));
        return true;
      } catch {
        // Keep unsynced records queued in IndexedDB for next attempt
        return false;
      } finally {
        isSyncing = false;
      }
    },
  };
}
