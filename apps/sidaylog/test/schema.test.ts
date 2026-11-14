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
        since: 0,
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
        tracks: unknown[];
        entries: unknown[];
      };
    };
    expect(data.tables.tracks).toHaveLength(1);
    expect(data.tables.entries).toHaveLength(1);
  });
});
