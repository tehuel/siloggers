import type { Table } from "dexie";
import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import {
  openDatabase,
  createAppServer,
  createSyncRouter,
  requireUser,
  createSync,
  generateId,
  saveRecord,
  softDeleteRecords,
  deleteRecord,
  syncAuthSession,
  clearLocalSession,
  getCachedUser,
  type AuthEnv,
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
    parent: { column: "parent_id", table: "parents" },
  },
];

function setupTestApp() {
  const db = openDatabase(":memory:");
  db.exec(`
    CREATE TABLE parents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE children (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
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

function authHeaders(user: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "Remote-User": user,
  };
}

describe("@siloggers/core sync & central auth", () => {
  test("requires authenticated user on /api/me and /api/sync", async () => {
    const { app } = setupTestApp();
    const prevDevUser = process.env.DEV_USER;
    delete process.env.DEV_USER;

    try {
      expect((await app.request("/api/health")).status).toBe(200);
      expect((await app.request("/api/me")).status).toBe(401);
      expect((await app.request("/api/sync")).status).toBe(401);
      expect(
        (
          await app.request("/api/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tables: {} }),
          })
        ).status
      ).toBe(401);

      const meRes = await app.request("/api/me", {
        headers: { "Remote-User": "alice" },
      });
      expect(meRes.status).toBe(200);
      expect(await meRes.json()).toEqual({ user: "alice" });
    } finally {
      if (prevDevUser !== undefined) process.env.DEV_USER = prevDevUser;
    }
  });

  test("requireUser middleware rejects unauthenticated requests and sets user on context", async () => {
    const customApp = new Hono<AuthEnv>().get("/protected", requireUser, (c) =>
      c.json({ who: c.get("user") })
    );
    const prevDevUser = process.env.DEV_USER;
    delete process.env.DEV_USER;

    try {
      expect((await customApp.request("/protected")).status).toBe(401);

      const okRes = await customApp.request("/protected", {
        headers: { "Remote-User": "carol" },
      });
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ who: "carol" });
    } finally {
      if (prevDevUser !== undefined) process.env.DEV_USER = prevDevUser;
    }
  });

  test("createAppServer mounts /api sync routes and optional /api/hooks router", async () => {
    const db = openDatabase(":memory:");
    db.exec(`
      CREATE TABLE parents (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE children (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        parent_id TEXT NOT NULL REFERENCES parents(id),
        amount REAL NOT NULL,
        updated_at INTEGER NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0
      );
    `);

    const hooks = new Hono().post("/ping", (c) => c.json({ ok: true }));
    const app = createAppServer({
      db,
      syncTables: TEST_TABLES,
      webhookRouter: hooks,
    });

    expect((await app.request("/api/health")).status).toBe(200);
    const hookRes = await app.request("/api/hooks/ping", { method: "POST" });
    expect(hookRes.status).toBe(200);
    expect(await hookRes.json()).toEqual({ ok: true });
  });

  test("pushes and pulls parent/child records in a single POST request", async () => {
    const { app } = setupTestApp();

    const syncRes = await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("alice"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Auto", updated_at: 1000, deleted: 0 }],
          children: [
            { id: "c1", parent_id: "p1", amount: 50, updated_at: 1000, deleted: 0 },
          ],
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

  test("isolates data per user and prevents cross-user overwrites", async () => {
    const { app } = setupTestApp();

    await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("alice"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "shared-id", name: "Alice Car", updated_at: 1000, deleted: 0 }],
        },
      }),
    });

    // Bob tries to overwrite Alice's record with a newer timestamp and same ID
    await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("bob"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "shared-id", name: "Bob Hijack", updated_at: 2000, deleted: 0 }],
        },
      }),
    });

    const alicePull = (await (
      await app.request("/api/sync", {
        headers: { "Remote-User": "alice" },
      })
    ).json()) as { tables: { parents: Array<{ name: string }> } };
    expect(alicePull.tables.parents).toHaveLength(1);
    expect(alicePull.tables.parents[0]?.name).toBe("Alice Car");

    const bobPull = (await (
      await app.request("/api/sync", {
        headers: { "Remote-User": "bob" },
      })
    ).json()) as { tables: { parents: unknown[] } };
    expect(bobPull.tables.parents).toHaveLength(0);
  });

  test("rejects child pushes referencing another user's parent", async () => {
    const { app } = setupTestApp();

    await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("alice"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "alice-parent", name: "Alice", updated_at: 1000, deleted: 0 }],
        },
      }),
    });

    // Bob tries to attach a child record to Alice's parent ID
    const bobPush = await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("bob"),
      body: JSON.stringify({
        tables: {
          children: [
            {
              id: "bob-child",
              parent_id: "alice-parent",
              amount: 99,
              updated_at: 2000,
              deleted: 0,
            },
          ],
        },
      }),
    });
    expect(bobPush.status).toBe(200);
    const bobData = (await bobPush.json()) as {
      tables: { children: unknown[] };
    };
    expect(bobData.tables.children).toHaveLength(0);
  });

  test("rejects invalid sync payload with 400", async () => {
    const { app } = setupTestApp();
    const res = await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("alice"),
      body: JSON.stringify({ tables: "bad" }),
    });
    expect(res.status).toBe(400);
  });

  test("enforces last-write-wins on updated_at without timestamp clamping", async () => {
    const { app } = setupTestApp();

    await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("alice"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Nuevo", updated_at: 1000, deleted: 0 }],
        },
      }),
    });

    await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("alice"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Viejo", updated_at: 100, deleted: 0 }],
        },
      }),
    });

    const pullRes = await app.request("/api/sync", {
      headers: { "Remote-User": "alice" },
    });
    const pulled = (await pullRes.json()) as {
      tables: { parents: Array<{ name: string; updated_at: number }> };
    };
    expect(pulled.tables.parents[0]?.name).toBe("Nuevo");
    expect(pulled.tables.parents[0]?.updated_at).toBe(1000);

    await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("alice"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Actualizado", updated_at: 2000, deleted: 0 }],
        },
      }),
    });

    const pullRes2 = await app.request("/api/sync", {
      headers: { "Remote-User": "alice" },
    });
    const pulled2 = (await pullRes2.json()) as {
      tables: { parents: Array<{ name: string; updated_at: number }> };
    };
    expect(pulled2.tables.parents).toHaveLength(1);
    expect(pulled2.tables.parents[0]?.name).toBe("Actualizado");
  });

  test("full pull returns older offline records pushed late", async () => {
    const { app } = setupTestApp();

    await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("alice"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p-new", name: "Online", updated_at: 5000, deleted: 0 }],
        },
      }),
    });

    // Second device comes back online later and pushes an older offline record
    await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("alice"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p-offline", name: "Offline", updated_at: 1000, deleted: 0 }],
        },
      }),
    });

    const pullRes = await app.request("/api/sync", {
      headers: { "Remote-User": "alice" },
    });
    const pulled = (await pullRes.json()) as {
      tables: { parents: Array<{ id: string }> };
    };
    expect(pulled.tables.parents.map((p) => p.id)).toEqual([
      "p-offline",
      "p-new",
    ]);
  });

  test("client saveRecord, deleteRecord, createSync, and session helpers work end-to-end", async () => {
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
      async bulkGet(ids: string[]) {
        return ids.map((id) => store.get(id));
      },
      async put(rec: ParentRecord) {
        store.set(rec.id, rec);
        return rec.id;
      },
      async bulkPut(recs: ParentRecord[]) {
        for (const r of recs) store.set(r.id, r);
      },
      async bulkDelete(ids: string[]) {
        for (const id of ids) store.delete(id);
      },
      async clear() {
        store.clear();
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

    const origNav = globalThis.navigator;
    const origStorage = globalThis.localStorage;
    const origFetch = globalThis.fetch;
    const storageMap = new Map<string, string>();
    let currentUserHeader: string | null = "alice";

    Object.defineProperty(globalThis, "navigator", {
      value: { onLine: true },
      configurable: true,
    });
    Object.defineProperty(globalThis, "localStorage", {
      value: {
        getItem: (k: string) => storageMap.get(k) ?? null,
        setItem: (k: string, v: string) => storageMap.set(k, v),
        removeItem: (k: string) => storageMap.delete(k),
      },
      configurable: true,
    });
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (currentUserHeader) headers.set("Remote-User", currentUserHeader);
      return app.request(String(input), { ...init, headers });
    }) as typeof fetch;

    try {
      const session1 = await syncAuthSession([fakeTable]);
      expect(session1).toBe("alice");
      expect(getCachedUser()).toBe("alice");

      const saved = await saveRecord(fakeTable, { name: "Camioneta" }, "p-client");
      expect(saved.id).toBe("p-client");
      expect(saved.user_id).toBe("alice");
      expect(store.get("p-client")?.synced).toBe(0);

      const bulkA = await saveRecord(fakeTable, { name: "Bulk A" }, "p-bulk-a");
      const bulkB = await saveRecord(fakeTable, { name: "Bulk B" }, "p-bulk-b");
      await softDeleteRecords(fakeTable, [bulkA, bulkB], 1234);
      expect(store.get("p-bulk-a")).toMatchObject({
        deleted: 1,
        updated_at: 1234,
        synced: 0,
      });
      expect(store.get("p-bulk-b")).toMatchObject({
        deleted: 1,
        updated_at: 1234,
        synced: 0,
      });

      expect(await deleteRecord(fakeTable, "p-client")).toBe(true);
      expect(store.get("p-client")?.deleted).toBe(1);
      expect(await deleteRecord(fakeTable, "p-client")).toBe(false);
      expect(await deleteRecord(fakeTable, "missing")).toBe(false);

      const sync = createSync([fakeTable]);
      expect(await sync()).toBe(true);
      expect(store.get("p-client")?.synced).toBe(1);

      // In-flight local edit is preserved when full pull returns the older server version
      store.set("p-race", {
        id: "p-race",
        name: "v1",
        updated_at: 1000,
        deleted: 0,
        synced: 0,
      });
      const baseFetch = globalThis.fetch;
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const res = await baseFetch(input, init);
        // Simulate a local edit landing while the sync request was in-flight
        store.set("p-race", {
          id: "p-race",
          name: "v2-inflight",
          updated_at: 2000,
          deleted: 0,
          synced: 0,
        });
        return res;
      }) as typeof fetch;
      expect(await sync()).toBe(true);
      globalThis.fetch = baseFetch;
      expect(store.get("p-race")?.name).toBe("v2-inflight");
      expect(store.get("p-race")?.synced).toBe(0);

      // Next sync pushes the in-flight edit cleanly
      expect(await sync()).toBe(true);
      expect(store.get("p-race")?.name).toBe("v2-inflight");
      expect(store.get("p-race")?.synced).toBe(1);

      // Switching user clears local store
      currentUserHeader = "bob";
      const session2 = await syncAuthSession([fakeTable]);
      expect(session2).toBe("bob");
      expect(store.size).toBe(0);

      // Explicit logout clears session and store
      await saveRecord(fakeTable, { name: "Temp" }, "p-temp");
      await clearLocalSession([fakeTable]);
      expect(store.size).toBe(0);
      expect(getCachedUser()).toBeNull();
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

  test("redirects to /api/login on proxy auth redirects without clearing unsynced local records", async () => {
    const { app } = setupTestApp();
    const loginRes = await app.request("/api/login");
    expect(loginRes.status).toBe(302);
    expect(loginRes.headers.get("location")).toBe("/");

    interface ParentRecord extends SyncRecord {
      name: string;
    }
    const store = new Map<string, ParentRecord>();
    const fakeTable = {
      name: "parents",
      async put(rec: ParentRecord) {
        store.set(rec.id, rec);
        return rec.id;
      },
      async get(id: string) {
        return store.get(id);
      },
      async clear() {
        store.clear();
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

    const origNav = globalThis.navigator;
    const origStorage = globalThis.localStorage;
    const origFetch = globalThis.fetch;
    const origWindow = globalThis.window;
    const storageMap = new Map<string, string>([["siloggers_user", "alice"]]);
    const assignedUrls: string[] = [];
    const seenRedirects: Array<RequestRedirect | undefined> = [];
    let fetchMode: "302" | "opaqueredirect" = "302";

    Object.defineProperty(globalThis, "navigator", {
      value: { onLine: true },
      configurable: true,
    });
    Object.defineProperty(globalThis, "localStorage", {
      value: {
        getItem: (k: string) => storageMap.get(k) ?? null,
        setItem: (k: string, v: string) => storageMap.set(k, v),
        removeItem: (k: string) => storageMap.delete(k),
      },
      configurable: true,
    });
    Object.defineProperty(globalThis, "window", {
      value: {
        location: {
          assign: (url: string) => {
            assignedUrls.push(url);
          },
        },
      },
      configurable: true,
    });
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      seenRedirects.push(init?.redirect);
      if (fetchMode === "opaqueredirect") {
        return { status: 0, ok: false, type: "opaqueredirect" } as Response;
      }
      return new Response(null, {
        status: 302,
        headers: { Location: "https://auth.example.com/login" },
      });
    }) as typeof fetch;

    try {
      await saveRecord(fakeTable, { name: "Pending entry" }, "p-pending");

      const sync = createSync([fakeTable]);
      expect(await sync()).toBe(false);
      expect(store.get("p-pending")?.synced).toBe(0);

      fetchMode = "opaqueredirect";
      expect(await syncAuthSession([fakeTable])).toBe("alice");
      expect(store.get("p-pending")?.synced).toBe(0);

      expect(seenRedirects).toEqual(["manual", "manual"]);
      expect(assignedUrls).toEqual(["/api/login", "/api/login"]);
    } finally {
      Object.defineProperty(globalThis, "navigator", {
        value: origNav,
        configurable: true,
      });
      Object.defineProperty(globalThis, "localStorage", {
        value: origStorage,
        configurable: true,
      });
      Object.defineProperty(globalThis, "window", {
        value: origWindow,
        configurable: true,
      });
      globalThis.fetch = origFetch;
    }
  });

  test("generateId returns a valid v4 UUID even when crypto.randomUUID is unavailable", () => {
    const uuidV4 =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    expect(generateId()).toMatch(uuidV4);

    const origRandomUUID = crypto.randomUUID;
    Object.defineProperty(crypto, "randomUUID", {
      value: undefined,
      configurable: true,
    });
    try {
      const a = generateId();
      const b = generateId();
      expect(a).toMatch(uuidV4);
      expect(b).toMatch(uuidV4);
      expect(a).not.toBe(b);
    } finally {
      Object.defineProperty(crypto, "randomUUID", {
        value: origRandomUUID,
        configurable: true,
      });
    }
  });

  test("shares root and child records with collaborators, preserves creator user_id, and reconciles revoked access", async () => {
    const sharedTables: SyncTable[] = [
      {
        table: "parents",
        columns: ["id", "name"],
        membership: {
          table: "parent_members",
          resourceColumn: "parent_id",
        },
      },
      {
        table: "parent_members",
        columns: ["id", "parent_id", "member_id"],
        parent: { column: "parent_id", table: "parents" },
      },
      {
        table: "children",
        columns: ["id", "parent_id", "amount"],
        parent: { column: "parent_id", table: "parents" },
      },
    ];

    const db = openDatabase(":memory:");
    db.exec(`
      CREATE TABLE parents (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE parent_members (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        parent_id TEXT NOT NULL REFERENCES parents(id),
        member_id TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE children (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        parent_id TEXT NOT NULL REFERENCES parents(id),
        amount REAL NOT NULL,
        updated_at INTEGER NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0
      );
    `);

    const app = new Hono();
    app.route("/api", createSyncRouter(db, sharedTables));

    // Alice creates a parent, an entry, and shares it with Bob
    await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("alice"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Auto", updated_at: 1000, deleted: 0 }],
          parent_members: [
            { id: "m1", parent_id: "p1", member_id: "bob", updated_at: 1000, deleted: 0 },
          ],
          children: [
            { id: "c1", parent_id: "p1", amount: 50, updated_at: 1000, deleted: 0 },
          ],
        },
      }),
    });

    // Carol (not a member) cannot see or modify Alice's parent or children
    const carolRes = await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("carol"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Carol Hijack", updated_at: 5000, deleted: 0 }],
          children: [
            { id: "c1", parent_id: "p1", amount: 999, updated_at: 5000, deleted: 0 },
            { id: "c-carol", parent_id: "p1", amount: 10, updated_at: 5000, deleted: 0 },
          ],
        },
      }),
    });
    const carolData = (await carolRes.json()) as {
      tables: { parents: unknown[]; children: unknown[] };
    };
    expect(carolData.tables.parents).toHaveLength(0);
    expect(carolData.tables.children).toHaveLength(0);

    // Bob pulls and sees Alice's parent + child with creator user_id
    const bobPullRes = await app.request("/api/sync", {
      headers: { "Remote-User": "bob" },
    });
    const bobPull = (await bobPullRes.json()) as {
      tables: {
        parents: Array<{ id: string; name: string; user_id: string }>;
        children: Array<{ id: string; amount: number; user_id: string }>;
      };
    };
    expect(bobPull.tables.parents).toHaveLength(1);
    expect(bobPull.tables.parents[0]?.user_id).toBe("alice");
    expect(bobPull.tables.children).toHaveLength(1);
    expect(bobPull.tables.children[0]?.user_id).toBe("alice");

    // Bob adds a child, edits Alice's child, and renames the parent
    await app.request("/api/sync", {
      method: "POST",
      headers: authHeaders("bob"),
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Auto Familiar", updated_at: 2000, deleted: 0 }],
          children: [
            { id: "c1", parent_id: "p1", amount: 75, updated_at: 2000, deleted: 0 },
            { id: "c2", parent_id: "p1", amount: 30, updated_at: 2000, deleted: 0 },
          ],
        },
      }),
    });

    // Alice sees Bob's changes, and original creator user_id is preserved on p1 & c1
    const alicePullRes = await app.request("/api/sync", {
      headers: { "Remote-User": "alice" },
    });
    const alicePull = (await alicePullRes.json()) as {
      tables: {
        parents: Array<{ id: string; name: string; user_id: string }>;
        children: Array<{ id: string; amount: number; user_id: string }>;
      };
    };
    expect(alicePull.tables.parents[0]).toMatchObject({
      id: "p1",
      name: "Auto Familiar",
      user_id: "alice",
    });
    expect(alicePull.tables.children).toHaveLength(2);
    expect(alicePull.tables.children.find((c) => c.id === "c1")).toMatchObject({
      amount: 75,
      user_id: "alice",
    });
    expect(alicePull.tables.children.find((c) => c.id === "c2")).toMatchObject({
      amount: 30,
      user_id: "bob",
    });

    // Test client-side reconciliation when Alice revokes Bob's membership
    const bobStore = new Map<string, SyncRecord>();
    const bobParentsTable = {
      name: "parents",
      async get(id: string) {
        return bobStore.get(id);
      },
      async bulkGet(ids: string[]) {
        return ids.map((id) => bobStore.get(id));
      },
      async put(rec: SyncRecord) {
        bobStore.set(rec.id, rec);
        return rec.id;
      },
      async bulkPut(recs: SyncRecord[]) {
        for (const r of recs) bobStore.set(r.id, r);
      },
      async bulkDelete(ids: string[]) {
        for (const id of ids) bobStore.delete(id);
      },
      where(field: keyof SyncRecord) {
        return {
          equals(val: unknown) {
            return {
              async toArray() {
                return [...bobStore.values()].filter((r) => r[field] === val);
              },
            };
          },
        };
      },
    } as unknown as Table<SyncRecord, string>;

    const origNav = globalThis.navigator;
    const origFetch = globalThis.fetch;
    Object.defineProperty(globalThis, "navigator", {
      value: { onLine: true },
      configurable: true,
    });
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      headers.set("Remote-User", "bob");
      return app.request(String(input), { ...init, headers });
    }) as typeof fetch;

    try {
      const bobSync = createSync([bobParentsTable]);
      expect(await bobSync()).toBe(true);
      expect(bobStore.has("p1")).toBe(true);

      // Alice revokes Bob's membership
      await app.request("/api/sync", {
        method: "POST",
        headers: authHeaders("alice"),
        body: JSON.stringify({
          tables: {
            parent_members: [
              { id: "m1", parent_id: "p1", member_id: "bob", updated_at: 3000, deleted: 1 },
            ],
          },
        }),
      });

      // Bob syncs again: p1 is removed from Bob's local table
      expect(await bobSync()).toBe(true);
      expect(bobStore.has("p1")).toBe(false);
    } finally {
      Object.defineProperty(globalThis, "navigator", {
        value: origNav,
        configurable: true,
      });
      globalThis.fetch = origFetch;
    }
  });
});
