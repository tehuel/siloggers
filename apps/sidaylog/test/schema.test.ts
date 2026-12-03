import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createSyncRouter, openDatabase } from "@siloggers/core";
import { initSidaylogSchema, SIDAYLOG_SYNC_TABLES } from "../src/schema.ts";

describe("sidaylog schema & sync", () => {
  test("syncs tracks and entries with foreign keys", async () => {
    const db = openDatabase(":memory:");
    initSidaylogSchema(db);

    const app = new Hono();
    app.route("/api", createSyncRouter(db, SIDAYLOG_SYNC_TABLES));

    const res = await app.request("/api/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Remote-User": "alice",
      },
      body: JSON.stringify({
        tables: {
          tracks: [
            {
              id: "agua",
              name: "Agua",
              type: "numeric",
              chart_dashboard: "bars",
              chart_7d: "bars",
              chart_30d: "bars",
              chart_12m: "bars",
              chart_range: "30d",
              sort_order: 2,
              created_at: "2026-11-14T00:00:00.000Z",
              updated_at: 1000,
              deleted: 0,
            },
          ],
          entries: [
            {
              id: "ev1",
              track_id: "agua",
              value: 2,
              note: "Litros",
              timestamp: "2026-11-14T08:00:00.000Z",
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
        tracks: Array<{ id: string; sort_order: number; chart_range: string }>;
        entries: unknown[];
      };
    };
    expect(data.tables.tracks).toHaveLength(1);
    expect(data.tables.tracks[0]?.sort_order).toBe(2);
    expect(data.tables.tracks[0]?.chart_range).toBe("30d");
    expect(data.tables.entries).toHaveLength(1);
  });

  test("syncs soft-deleted tracks and entries without foreign key errors", async () => {
    const db = openDatabase(":memory:");
    initSidaylogSchema(db);

    const app = new Hono();
    app.route("/api", createSyncRouter(db, SIDAYLOG_SYNC_TABLES));

    const createRes = await app.request("/api/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Remote-User": "alice",
      },
      body: JSON.stringify({
        tables: {
          tracks: [
            {
              id: "meditar",
              name: "Meditar",
              type: "habit",
              chart_dashboard: "grid",
              chart_7d: "grid",
              chart_30d: "grid",
              chart_12m: "grid",
              chart_range: "7d",
              sort_order: 1,
              created_at: "2026-11-14T00:00:00.000Z",
              updated_at: 1000,
              deleted: 0,
            },
          ],
          entries: [
            {
              id: "ev1",
              track_id: "meditar",
              value: null,
              note: "10m",
              timestamp: "2026-11-14T08:00:00.000Z",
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
          tracks: [
            {
              id: "meditar",
              name: "Meditar",
              type: "habit",
              chart_dashboard: "grid",
              chart_7d: "grid",
              chart_30d: "grid",
              chart_12m: "grid",
              chart_range: "7d",
              sort_order: 1,
              created_at: "2026-11-14T00:00:00.000Z",
              updated_at: 2000,
              deleted: 1,
            },
          ],
          entries: [
            {
              id: "ev1",
              track_id: "meditar",
              value: null,
              note: "10m",
              timestamp: "2026-11-14T08:00:00.000Z",
              updated_at: 2000,
              deleted: 1,
            },
          ],
        },
      }),
    });
    expect(deleteRes.status).toBe(200);
    const deleteData = (await deleteRes.json()) as {
      tables: {
        tracks: Array<{ id: string; deleted: number }>;
        entries: Array<{ id: string; deleted: number }>;
      };
    };
    expect(deleteData.tables.tracks[0]?.deleted).toBe(1);
    expect(deleteData.tables.entries[0]?.deleted).toBe(1);
  });
});
