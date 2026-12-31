import { describe, expect, test } from "bun:test";
import { openDatabase } from "@siloggers/core";
import type {
  EntryRecord,
  ShareRecord,
  TrackMemberRecord,
  TrackRecord,
  WebhookRecord,
} from "../src/db.ts";
import { seedSidaylog } from "../src/seed.ts";
import { createSidaylogApp } from "../src/server.ts";

const FIXED_NOW = new Date("2026-12-28T15:00:00.000Z");

describe("seedSidaylog", () => {
  test("seeds tracks of all types and entries accessible via sync API", async () => {
    const db = openDatabase(":memory:");
    const app = createSidaylogApp(db, { now: () => FIXED_NOW });

    const summary = seedSidaylog(db, "demo", FIXED_NOW);
    expect(summary.tracks).toBe(5);
    expect(summary.trackMembers).toBe(2);
    expect(summary.entries).toBeGreaterThan(100);
    expect(summary.webhooks).toBe(2);
    expect(summary.shares).toBe(2);

    const res = await app.request("/api/sync", {
      headers: { "Remote-User": "demo" },
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      tables: {
        tracks: TrackRecord[];
        track_members: TrackMemberRecord[];
        entries: EntryRecord[];
        webhooks: WebhookRecord[];
        shares: ShareRecord[];
      };
    };

    expect(data.tables.tracks).toHaveLength(summary.tracks);
    expect(data.tables.track_members).toHaveLength(summary.trackMembers);
    expect(data.tables.entries).toHaveLength(summary.entries);
    expect(data.tables.webhooks).toHaveLength(summary.webhooks);
    expect(data.tables.shares).toHaveLength(summary.shares);
    expect(new Set(data.tables.tracks.map((t) => t.type))).toEqual(
      new Set(["habit", "numeric", "text"])
    );
    expect(new Set(data.tables.tracks.map((t) => t.chart_dashboard))).toEqual(
      new Set(["grid", "bars", "line"])
    );

    const collabRes = await app.request("/api/sync", {
      headers: { "Remote-User": "colaborador" },
    });
    expect(collabRes.status).toBe(200);
    const collabData = (await collabRes.json()) as {
      tables: {
        tracks: TrackRecord[];
      };
    };
    expect(collabData.tables.tracks).toHaveLength(2);

    const hookRes = await app.request("/public/hooks/seed-demo-sidaylog-agua", {
      method: "POST",
    });
    expect(hookRes.status).toBe(201);

    const shareJsonRes = await app.request("/public/shares/seed-demo-sidaylog-share-ejercicio");
    expect(shareJsonRes.status).toBe(200);

    const shareSvgRes = await app.request("/public/shares/seed-demo-sidaylog-share-ejercicio.svg");
    expect(shareSvgRes.status).toBe(200);
  });

  test("is idempotent when run twice for the same user", () => {
    const db = openDatabase(":memory:");
    const first = seedSidaylog(db, "demo", FIXED_NOW);
    seedSidaylog(db, "demo", new Date("2026-12-29T15:00:00.000Z"));

    const count = (table: string) =>
      db.query<{ c: number }, []>(`SELECT COUNT(*) AS c FROM ${table}`).get()?.c;

    expect(count("tracks")).toBe(first.tracks);
    expect(count("track_members")).toBe(first.trackMembers);
    expect(count("entries")).toBe(first.entries);
    expect(count("webhooks")).toBe(first.webhooks);
    expect(count("shares")).toBe(first.shares);
  });

  test("isolates seeded data per user", async () => {
    const db = openDatabase(":memory:");
    const app = createSidaylogApp(db);

    const aliceSummary = seedSidaylog(db, "alice", FIXED_NOW);
    const bobSummary = seedSidaylog(db, "bob", FIXED_NOW);

    for (const [user, expected] of [
      ["alice", aliceSummary],
      ["bob", bobSummary],
    ] as const) {
      const res = await app.request("/api/sync", {
        headers: { "Remote-User": user },
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as {
        tables: {
          tracks: Array<{ user_id: string }>;
          track_members: Array<{ user_id: string }>;
          entries: Array<{ user_id: string }>;
          webhooks: Array<{ user_id: string }>;
          shares: Array<{ user_id: string }>;
        };
      };
      expect(data.tables.tracks).toHaveLength(expected.tracks);
      expect(data.tables.track_members).toHaveLength(expected.trackMembers);
      expect(data.tables.entries).toHaveLength(expected.entries);
      expect(data.tables.webhooks).toHaveLength(expected.webhooks);
      expect(data.tables.shares).toHaveLength(expected.shares);
      expect(data.tables.tracks.every((t) => t.user_id === user)).toBe(true);
      expect(data.tables.webhooks.every((w) => w.user_id === user)).toBe(true);
      expect(data.tables.shares.every((s) => s.user_id === user)).toBe(true);
    }
  });
});
