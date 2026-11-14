import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { openDatabase, createSyncRouter, type SyncTableConfig } from "../src/index.ts";

const TEST_TABLES: SyncTableConfig[] = [
  {
    key: "parents",
    table: "parents",
    columns: ["id", "name"],
  },
  {
    key: "children",
    table: "children",
    columns: ["id", "parent_id", "amount"],
  },
];

function setupTestApp() {
  const db = openDatabase({ defaultPath: ":memory:" });
  db.exec(`
    CREATE TABLE parents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE children (
      id TEXT PRIMARY KEY,
      parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
      amount REAL NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );
  `);

  const app = new Hono();
  app.route("/api", createSyncRouter({ db, tables: TEST_TABLES }));
  return { db, app };
}

describe("@siloggers/core relational sync", () => {
  test("pushes and pulls relational parent/child records respecting FK order", async () => {
    const { app } = setupTestApp();

    const healthRes = await app.request("/api/health");
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as { status: string };
    expect(healthJson.status).toBe("ok");

    const pushRes = await app.request("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Auto", updated_at: 1000, deleted: 0 }],
          children: [{ id: "c1", parent_id: "p1", amount: 50, updated_at: 1000, deleted: 0 }],
        },
      }),
    });
    expect(pushRes.status).toBe(200);

    const pullRes = await app.request("/api/sync?since=0");
    expect(pullRes.status).toBe(200);
    const pulled = (await pullRes.json()) as {
      tables: { parents: Array<{ id: string; name: string }>; children: Array<{ id: string; amount: number }> };
      serverTime: number;
    };

    expect(pulled.tables.parents).toHaveLength(1);
    expect(pulled.tables.parents[0]?.name).toBe("Auto");
    expect(pulled.tables.children).toHaveLength(1);
    expect(pulled.tables.children[0]?.amount).toBe(50);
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

  test("enforces last-write-wins on updated_at", async () => {
    const { app } = setupTestApp();

    await app.request("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tables: {
          parents: [{ id: "p1", name: "Nuevo", updated_at: Date.now() + 5000, deleted: 0 }],
        },
      }),
    });

    // Older timestamp should not overwrite newer record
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
      tables: { parents: Array<{ name: string }> };
    };
    expect(pulled.tables.parents[0]?.name).toBe("Nuevo");
  });
});
