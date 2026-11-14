import type { Table } from "dexie";
import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import {
  openDatabase,
  createSyncRouter,
  createSync,
  saveRecord,
  deleteRecord,
  type SyncRecord,
  type SyncTable,
} from "../src/index.ts";

const TEST_TABLES: SyncTable[] = [
  {
    table: "parents",
    columns: ["id", "name"],
  },
  {
    table: "children",
    columns: ["id", "parent_id", "amount"],
  },
];

function setupTestApp() {
  const db = openDatabase(":memory:");
  db.exec(`
    CREATE TABLE parents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE children (
      id TEXT PRIMARY KEY,
      parent_id TEXT NOT NULL REFERENCES parents(id),
      amount REAL NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );
  `);

  const app = new Hono();
  app.route("/api", createSyncRouter(db, TEST_TABLES));
  return { db, app };
}

describe("@siloggers/core sync", () => {
  test("pushes and pulls parent/child records in a single POST request", async () => {
    const { app } = setupTestApp();

    const healthRes = await app.request("/api/health");
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as { status: string };
    expect(healthJson.status).toBe("ok");

    const syncRes = await app.request("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        since: 0,
        tables: {
          parents: [{ id: "p1", name: "Auto", updated_at: 1000, deleted: 0 }],
          children: [{ id: "c1", parent_id: "p1", amount: 50, updated_at: 1000, deleted: 0 }],
        },
      }),
    });
    expect(syncRes.status).toBe(200);
    const synced = (await syncRes.json()) as {
      tables: {
        parents: Array<{ id: string; name: string }>;
        children: Array<{ id: string; amount: number }>;
      };
      serverTime: number;
    };

    expect(synced.tables.parents).toHaveLength(1);
    expect(synced.tables.parents[0]?.name).toBe("Auto");
    expect(synced.tables.children).toHaveLength(1);
    expect(synced.tables.children[0]?.amount).toBe(50);
  });

  test("rejects invalid sync payload with 400", async () => {
    const { app } = setupTestApp();
    const res = await app.request("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tables: "bad" }),
    });
    expect(res.status).toBe(400);
  });

  test("enforces last-write-wins on updated_at without timestamp clamping", async () => {
    const { app } = setupTestApp();

    await app.request("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Nuevo", updated_at: 1000, deleted: 0 }],
        },
      }),
    });

    // Older timestamp (100 < 1000) must not overwrite newer record
    await app.request("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Viejo", updated_at: 100, deleted: 0 }],
        },
      }),
    });

    const pullRes = await app.request("/api/sync?since=0");
    const pulled = (await pullRes.json()) as {
      tables: { parents: Array<{ name: string; updated_at: number }> };
    };
    expect(pulled.tables.parents[0]?.name).toBe("Nuevo");
    expect(pulled.tables.parents[0]?.updated_at).toBe(1000);

    // Newer timestamp (2000 > 1000) overwrites existing record
    await app.request("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Actualizado", updated_at: 2000, deleted: 0 }],
        },
      }),
    });

    const pullRes2 = await app.request("/api/sync?since=1000");
    const pulled2 = (await pullRes2.json()) as {
      tables: { parents: Array<{ name: string; updated_at: number }> };
    };
    expect(pulled2.tables.parents).toHaveLength(1);
    expect(pulled2.tables.parents[0]?.name).toBe("Actualizado");
  });

  test("client saveRecord, deleteRecord, and createSync work end-to-end", async () => {
    const { app } = setupTestApp();

    interface ParentRecord extends SyncRecord {
      name: string;
    }

    const store = new Map<string, ParentRecord>();
    const fakeTable = {
      name: "parents",
      async get(id: string) {
        return store.get(id);
      },
      async put(rec: ParentRecord) {
        store.set(rec.id, rec);
        return rec.id;
      },
       async bulkPut(recs: ParentRecord[]) {
        for (const r of recs) store.set(r.id, r);
      },
      where(field: keyof ParentRecord) {
        return {
          equals(val: unknown) {
            return {
              async toArray() {
                return [...store.values()].filter((r) => r[field] === val);
              },
            };
          },
        };
      },
    } as unknown as Table<ParentRecord, string>;

    const id = await saveRecord(fakeTable, { name: "Camioneta" }, "p-client");
    expect(id).toBe("p-client");
    expect(store.get("p-client")?.synced).toBe(0);
    expect(store.get("p-client")?.deleted).toBe(0);

    await deleteRecord(fakeTable, "p-client");
    expect(store.get("p-client")?.deleted).toBe(1);
    expect(store.get("p-client")?.synced).toBe(0);

    // Mock browser globals for createSync
    const origNav = globalThis.navigator;
    const origStorage = globalThis.localStorage;
    const origFetch = globalThis.fetch;
    const storageMap = new Map<string, string>();

    Object.defineProperty(globalThis, "navigator", {
      value: { onLine: true },
      configurable: true,
    });
    Object.defineProperty(globalThis, "localStorage", {
      value: {
        getItem: (k: string) => storageMap.get(k) ?? null,
        setItem: (k: string, v: string) => storageMap.set(k, v),
      },
      configurable: true,
    });
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
      app.request(String(input), init)) as typeof fetch;

    try {
      const sync = createSync([fakeTable]);
      const ok = await sync();
      expect(ok).toBe(true);
      expect(store.get("p-client")?.synced).toBe(1);
      expect(Number(storageMap.get("last_sync"))).toBeGreaterThan(0);
    } finally {
      Object.defineProperty(globalThis, "navigator", {
        value: origNav,
        configurable: true,
      });
      Object.defineProperty(globalThis, "localStorage", {
        value: origStorage,
        configurable: true,
      });
      globalThis.fetch = origFetch;
    }
  });
});
