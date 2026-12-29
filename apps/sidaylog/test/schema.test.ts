import { describe, expect, test } from "bun:test";
import { openDatabase } from "@siloggers/core";
import { initSidaylogSchema } from "../src/schema.ts";
import { createSidaylogApp } from "../src/server.ts";

describe("sidaylog schema & sync", () => {
  test("syncs tracks and entries with foreign keys", async () => {
    const db = openDatabase(":memory:");
    const app = createSidaylogApp(db);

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
        tracks: Array<{ id: string; chart_range: string; user_id: string }>;
        entries: Array<{ id: string; user_id: string }>;
      };
    };
    expect(data.tables.tracks).toHaveLength(1);
    expect(data.tables.tracks[0]?.chart_range).toBe("30d");
    expect(data.tables.tracks[0]?.user_id).toBe("alice");
    expect(data.tables.entries).toHaveLength(1);
    expect(data.tables.entries[0]?.user_id).toBe("alice");
  });

  test("shares tracks and entries with collaborators via track_members", async () => {
    const db = openDatabase(":memory:");
    const app = createSidaylogApp(db);

    await app.request("/api/sync", {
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
              chart_range: "7d",
              created_at: "2026-11-14T00:00:00.000Z",
              updated_at: 1000,
              deleted: 0,
            },
          ],
          track_members: [
            {
              id: "m1",
              track_id: "agua",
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
          entries: [
            {
              id: "e-bob",
              track_id: "agua",
              value: 3,
              note: "Bob",
              timestamp: "2026-11-14T09:00:00.000Z",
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
        tracks: Array<{ id: string; user_id: string }>;
        entries: Array<{ id: string; user_id: string }>;
      };
    };
    expect(bobData.tables.tracks).toHaveLength(1);
    expect(bobData.tables.tracks[0]?.user_id).toBe("alice");
    expect(bobData.tables.entries).toHaveLength(1);
    expect(bobData.tables.entries[0]?.user_id).toBe("bob");
  });

  test("syncs soft-deleted tracks and entries without foreign key errors", async () => {
    const db = openDatabase(":memory:");
    const app = createSidaylogApp(db);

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

  test("drops legacy sort_order column from existing tracks table", () => {
    const db = openDatabase(":memory:");
    db.exec(`
      CREATE TABLE tracks (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'habit',
        description TEXT,
        color TEXT,
        chart_dashboard TEXT NOT NULL DEFAULT 'grid',
        chart_7d TEXT NOT NULL DEFAULT 'grid',
        chart_30d TEXT NOT NULL DEFAULT 'grid',
        chart_12m TEXT NOT NULL DEFAULT 'grid',
        chart_range TEXT NOT NULL DEFAULT '7d',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at INTEGER NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0
      );
    `);

    initSidaylogSchema(db);
    const cols = db
      .query<{ name: string }, []>("PRAGMA table_info(tracks)")
      .all()
      .map((c) => c.name);
    expect(cols).not.toContain("sort_order");
  });

  test("migrates legacy UTC±H share timezone offsets to ISO format", () => {
    const db = openDatabase(":memory:");
    initSidaylogSchema(db);
    db.exec(`
      INSERT INTO tracks (id, user_id, name, type, chart_dashboard, chart_7d, chart_30d, chart_12m, chart_range, created_at, updated_at, deleted)
      VALUES ('t1', 'alice', 'Water', 'habit', 'grid', 'grid', 'grid', 'grid', '7d', '2026-12-01T00:00:00.000Z', 1000, 0);
      INSERT INTO shares (id, user_id, track_id, label, token, range, timezone, created_at, updated_at, deleted) VALUES
        ('s1', 'alice', 't1', 'ARG', 'tok1', '7d', 'UTC-3', '2026-12-01T00:00:00.000Z', 1000, 0),
        ('s2', 'alice', 't1', 'IST', 'tok2', '7d', 'UTC+5', '2026-12-01T00:00:00.000Z', 1000, 0),
        ('s3', 'alice', 't1', 'UTC0', 'tok3', '7d', 'UTC+0', '2026-12-01T00:00:00.000Z', 1000, 0),
        ('s4', 'alice', 't1', 'PlainUTC', 'tok4', '7d', 'UTC', '2026-12-01T00:00:00.000Z', 1000, 0),
        ('s5', 'alice', 't1', 'IANA', 'tok5', '7d', 'America/Argentina/Buenos_Aires', '2026-12-01T00:00:00.000Z', 1000, 0);
    `);

    initSidaylogSchema(db);
    const rows = db
      .query<{ id: string; timezone: string }, []>(
        "SELECT id, timezone FROM shares ORDER BY id"
      )
      .all();
    expect(rows).toEqual([
      { id: "s1", timezone: "-03:00" },
      { id: "s2", timezone: "+05:00" },
      { id: "s3", timezone: "UTC" },
      { id: "s4", timezone: "UTC" },
      { id: "s5", timezone: "America/Argentina/Buenos_Aires" },
    ]);
  });
});
