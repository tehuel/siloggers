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
              fuel_type: "regular",
              station: "YPF",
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
        refills: unknown[];
        expenses: unknown[];
      };
    };
    expect(data.tables.vehicles).toHaveLength(1);
    expect(data.tables.vehicles[0]?.color).toBe("#0d6efd");
    expect(data.tables.refills).toHaveLength(1);
    expect(data.tables.expenses).toHaveLength(1);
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
              fuel_type: "regular",
              station: "YPF",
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
});
