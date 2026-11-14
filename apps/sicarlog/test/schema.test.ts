import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createSyncRouter, openDatabase } from "@siloggers/core";
import { initSicarlogSchema, SICARLOG_SYNC_TABLES } from "../src/schema.ts";

describe("sicarlog relational schema & sync", () => {
  test("syncs vehicles, refills, and expenses with foreign keys", async () => {
    const db = openDatabase({ defaultPath: ":memory:" });
    initSicarlogSchema(db);

    const app = new Hono();
    app.route("/api", createSyncRouter({ db, tables: SICARLOG_SYNC_TABLES }));

    const pushRes = await app.request("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tables: {
          vehicles: [
            {
              id: "v1",
              name: "Mi Auto",
              distance_unit: "km",
              volume_unit: "L",
              currency: "$",
              updated_at: 1000,
              deleted: 0,
            },
          ],
          refills: [
            {
              id: "f1",
              vehicle_id: "v1",
              date: "2026-11-14",
              odometer: 12500,
              volume: 40,
              total_cost: 60000,
              full_tank: 1,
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
    expect(pushRes.status).toBe(200);

    const pullRes = await app.request("/api/sync?since=0");
    expect(pullRes.status).toBe(200);
    const data = (await pullRes.json()) as {
      tables: {
        vehicles: unknown[];
        refills: unknown[];
        expenses: unknown[];
      };
    };
    expect(data.tables.vehicles).toHaveLength(1);
    expect(data.tables.refills).toHaveLength(1);
    expect(data.tables.expenses).toHaveLength(1);
  });
});
