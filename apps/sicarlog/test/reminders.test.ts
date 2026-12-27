import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createSyncRouter, openDatabase } from "@siloggers/core";
import { initSicarlogSchema, SICARLOG_SYNC_TABLES } from "../src/schema.ts";

describe("reminders sync schema", () => {
  test("syncs reminders tied to a vehicle", async () => {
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
              consumption_unit: "L/100km",
              updated_at: 1000,
              deleted: 0,
            },
          ],
          reminders: [
            {
              id: "r1",
              vehicle_id: "v1",
              title: "Service",
              due_date: "2027-12-10",
              due_odometer: 60000,
              interval_months: 12,
              interval_distance: 10000,
              notes: "Aceite y filtros",
              completed: 0,
              updated_at: 1000,
              deleted: 0,
            },
          ],
        },
      }),
    });

    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      tables: { reminders: Array<{ id: string; title: string; due_odometer: number }> };
    };
    expect(data.tables.reminders).toHaveLength(1);
    expect(data.tables.reminders[0]?.title).toBe("Service");
    expect(data.tables.reminders[0]?.due_odometer).toBe(60000);
  });
});
