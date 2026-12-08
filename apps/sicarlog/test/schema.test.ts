import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createSyncRouter, openDatabase } from "@siloggers/core";
import { initSicarlogSchema, SICARLOG_SYNC_TABLES } from "../src/schema.ts";

describe("sicarlog schema & sync", () => {
  test("syncs vehicles, refills, and expenses with foreign keys", async () => {
    const db = openDatabase(":memory:");
    initSicarlogSchema(db);

    const app = new Hono();
    app.route("/api", createSyncRouter(db, SICARLOG_SYNC_TABLES));

    const res = await app.request("/api/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Remote-User": "alice",
      },
      body: JSON.stringify({
        tables: {
          vehicles: [
            {
              id: "v1",
              name: "Mi Auto",
              consumption_unit: "km/L",
              color: "#0d6efd",
              updated_at: 1000,
              deleted: 0,
            },
          ],
          refills: [
            {
              id: "f1",
              vehicle_id: "v1",
              date: "2026-11-14T10:30:00.000Z",
              odometer: 12500,
              volume: 40,
              total_cost: 60000,
              full_tank: 1,
              missed: 1,
              fuel_type: "regular",
              station: "YPF",
              latitude: -34.6037,
              longitude: -58.3816,
              updated_at: 1000,
              deleted: 0,
            },
          ],
          expenses: [
            {
              id: "e1",
              vehicle_id: "v1",
              date: "2026-11-14",
              category: "maintenance",
              amount: 25000,
              description: "Cambio de aceite",
              updated_at: 1000,
              deleted: 0,
            },
          ],
        },
      }),
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      tables: {
        vehicles: Array<{ color: string | null }>;
        refills: Array<{
          missed: number | null;
          latitude: number | null;
          longitude: number | null;
        }>;
        expenses: unknown[];
      };
    };
    expect(data.tables.vehicles).toHaveLength(1);
    expect(data.tables.vehicles[0]?.color).toBe("#0d6efd");
    expect(data.tables.refills).toHaveLength(1);
    expect(data.tables.refills[0]?.missed).toBe(1);
    expect(data.tables.refills[0]?.latitude).toBe(-34.6037);
    expect(data.tables.refills[0]?.longitude).toBe(-58.3816);
    expect(data.tables.expenses).toHaveLength(1);
  });

  test("migrates legacy refills table missing missed and geolocation columns", () => {
    const db = openDatabase(":memory:");
    db.exec(`
      CREATE TABLE vehicles (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        consumption_unit TEXT NOT NULL DEFAULT 'L/100km',
        color TEXT,
        updated_at INTEGER NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE refills (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
        date TEXT NOT NULL,
        odometer REAL NOT NULL,
        volume REAL NOT NULL,
        total_cost REAL NOT NULL,
        full_tank INTEGER NOT NULL DEFAULT 1,
        fuel_type TEXT,
        station TEXT,
        notes TEXT,
        updated_at INTEGER NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0
      );
    `);

    initSicarlogSchema(db);
    const cols = db
      .query<{ name: string }, []>("PRAGMA table_info(refills)")
      .all()
      .map((c) => c.name);
    expect(cols).toContain("missed");
    expect(cols).toContain("latitude");
    expect(cols).toContain("longitude");
  });

  test("syncs soft-deleted vehicles, refills, and expenses without foreign key errors", async () => {
    const db = openDatabase(":memory:");
    initSicarlogSchema(db);

    const app = new Hono();
    app.route("/api", createSyncRouter(db, SICARLOG_SYNC_TABLES));

    const createRes = await app.request("/api/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Remote-User": "alice",
      },
      body: JSON.stringify({
        tables: {
          vehicles: [
            {
              id: "v1",
              name: "Mi Auto",
              consumption_unit: "km/L",
              color: "#0d6efd",
              updated_at: 1000,
              deleted: 0,
            },
          ],
          refills: [
            {
              id: "f1",
              vehicle_id: "v1",
              date: "2026-11-14T10:30:00.000Z",
              odometer: 12500,
              volume: 40,
              total_cost: 60000,
              full_tank: 1,
              missed: 1,
              fuel_type: "regular",
              station: "YPF",
              latitude: -34.6037,
              longitude: -58.3816,
              updated_at: 1000,
              deleted: 0,
            },
          ],
          expenses: [
            {
              id: "e1",
              vehicle_id: "v1",
              date: "2026-11-14",
              category: "maintenance",
              amount: 25000,
              description: "Cambio de aceite",
              updated_at: 1000,
              deleted: 0,
            },
          ],
        },
      }),
    });
    expect(createRes.status).toBe(200);

    const deleteRes = await app.request("/api/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Remote-User": "alice",
      },
      body: JSON.stringify({
        tables: {
          vehicles: [
            {
              id: "v1",
              name: "Mi Auto",
              consumption_unit: "km/L",
              updated_at: 2000,
              deleted: 1,
            },
          ],
          refills: [
            {
              id: "f1",
              vehicle_id: "v1",
              date: "2026-11-14T10:30:00.000Z",
              odometer: 12500,
              volume: 40,
              total_cost: 60000,
              full_tank: 1,
              fuel_type: "regular",
              station: "YPF",
              updated_at: 2000,
              deleted: 1,
            },
          ],
          expenses: [
            {
              id: "e1",
              vehicle_id: "v1",
              date: "2026-11-14",
              category: "maintenance",
              amount: 25000,
              description: "Cambio de aceite",
              updated_at: 2000,
              deleted: 1,
            },
          ],
        },
      }),
    });
    expect(deleteRes.status).toBe(200);
    const deletedData = (await deleteRes.json()) as {
      tables: {
        vehicles: Array<{ deleted: number }>;
        refills: Array<{ deleted: number }>;
        expenses: Array<{ deleted: number }>;
      };
    };
    expect(deletedData.tables.vehicles[0]?.deleted).toBe(1);
    expect(deletedData.tables.refills[0]?.deleted).toBe(1);
    expect(deletedData.tables.expenses[0]?.deleted).toBe(1);
  });

  test("shares vehicles, refills, and expenses with collaborators via vehicle_members", async () => {
    const db = openDatabase(":memory:");
    initSicarlogSchema(db);

    const app = new Hono();
    app.route("/api", createSyncRouter(db, SICARLOG_SYNC_TABLES));

    await app.request("/api/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Remote-User": "alice",
      },
      body: JSON.stringify({
        tables: {
          vehicles: [
            {
              id: "v1",
              name: "Auto Familiar",
              consumption_unit: "km/L",
              updated_at: 1000,
              deleted: 0,
            },
          ],
          vehicle_members: [
            {
              id: "vm1",
              vehicle_id: "v1",
              member_id: "bob",
              created_at: "2026-11-14T00:00:00.000Z",
              updated_at: 1000,
              deleted: 0,
            },
          ],
        },
      }),
    });

    const bobRes = await app.request("/api/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Remote-User": "bob",
      },
      body: JSON.stringify({
        tables: {
          refills: [
            {
              id: "f-bob",
              vehicle_id: "v1",
              date: "2026-11-15T10:00:00.000Z",
              odometer: 13000,
              volume: 35,
              total_cost: 50000,
              full_tank: 1,
              updated_at: 2000,
              deleted: 0,
            },
          ],
          expenses: [
            {
              id: "e-bob",
              vehicle_id: "v1",
              date: "2026-11-15",
              category: "tolls",
              amount: 3000,
              description: "Peaje",
              updated_at: 2000,
              deleted: 0,
            },
          ],
        },
      }),
    });
    expect(bobRes.status).toBe(200);
    const bobData = (await bobRes.json()) as {
      tables: {
        vehicles: Array<{ id: string; user_id: string }>;
        refills: Array<{ id: string; user_id: string }>;
        expenses: Array<{ id: string; user_id: string }>;
      };
    };
    expect(bobData.tables.vehicles).toHaveLength(1);
    expect(bobData.tables.vehicles[0]?.user_id).toBe("alice");
    expect(bobData.tables.refills).toHaveLength(1);
    expect(bobData.tables.refills[0]?.user_id).toBe("bob");
    expect(bobData.tables.expenses).toHaveLength(1);
    expect(bobData.tables.expenses[0]?.user_id).toBe("bob");
  });
});
