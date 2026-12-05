import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createSyncRouter, openDatabase } from "@siloggers/core";
import { initSidaylogSchema, SIDAYLOG_SYNC_TABLES } from "../src/schema.ts";
import {
  createSidaylogPublicRouter,
  type PublicSharePayload,
} from "../src/public.ts";
import { parseSidaylogRoute } from "../src/hooks/useHashRoute.ts";

function createTestApp(fixedNow?: Date) {
  const db = openDatabase(":memory:");
  initSidaylogSchema(db);
  const app = new Hono()
    .route("/api", createSyncRouter(db, SIDAYLOG_SYNC_TABLES))
    .route(
      "/api/public",
      createSidaylogPublicRouter(db, fixedNow ? () => fixedNow : undefined)
    );
  return { db, app };
}

async function syncPush(
  app: Hono,
  user: string,
  tables: Record<string, unknown[]>
) {
  return app.request("/api/sync", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Remote-User": user,
    },
    body: JSON.stringify({ tables }),
  });
}

describe("sidaylog shares & public API", () => {
  test("syncs shares create, soft-delete, and enforces track ownership", async () => {
    const { app } = createTestApp();

    const createRes = await syncPush(app, "alice", {
      tracks: [
        {
          id: "t-habit",
          name: "Agua",
          type: "habit",
          chart_dashboard: "grid",
          chart_7d: "grid",
          chart_30d: "grid",
          chart_12m: "grid",
          chart_range: "7d",
          sort_order: 1,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
      shares: [
        {
          id: "sh-1",
          track_id: "t-habit",
          label: "Portfolio",
          token: "pub_habit_1234567890123456789012",
          range: "7d",
          timezone: "America/Argentina/Buenos_Aires",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
    });
    expect(createRes.status).toBe(200);
    const created = (await createRes.json()) as {
      tables: { shares: Array<{ id: string; range: string; deleted: number }> };
    };
    expect(created.tables.shares).toHaveLength(1);
    expect(created.tables.shares[0]?.range).toBe("7d");
    expect(created.tables.shares[0]?.deleted).toBe(0);

    // Another user cannot attach a share to Alice's track
    const bobRes = await syncPush(app, "bob", {
      shares: [
        {
          id: "sh-bob",
          track_id: "t-habit",
          label: "Intento",
          token: "pub_bob_123456789012345678901234",
          range: "30d",
          timezone: "UTC",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
    });
    expect(bobRes.status).toBe(200);
    const bobData = (await bobRes.json()) as { tables: { shares: unknown[] } };
    expect(bobData.tables.shares).toHaveLength(0);

    // Soft-delete share
    const delRes = await syncPush(app, "alice", {
      shares: [
        {
          id: "sh-1",
          track_id: "t-habit",
          label: "Portfolio",
          token: "pub_habit_1234567890123456789012",
          range: "7d",
          timezone: "America/Argentina/Buenos_Aires",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 2000,
          deleted: 1,
        },
      ],
    });
    expect(delRes.status).toBe(200);
    const deleted = (await delRes.json()) as {
      tables: { shares: Array<{ id: string; deleted: number }> };
    };
    expect(deleted.tables.shares[0]?.deleted).toBe(1);
  });

  test("returns daily aggregated JSON respecting configured range and timezone, ignoring query params", async () => {
    // 2026-12-06T01:30:00Z is still 2026-12-05 22:30 in America/Argentina/Buenos_Aires (UTC-3)
    const fixedNow = new Date("2026-12-06T01:30:00.000Z");
    const { app } = createTestApp(fixedNow);

    await syncPush(app, "alice", {
      tracks: [
        {
          id: "t-num",
          name: "Agua",
          type: "numeric",
          description: "Nota privada del track",
          color: "#0d6efd",
          chart_dashboard: "bars",
          chart_7d: "bars",
          chart_30d: "bars",
          chart_12m: "bars",
          chart_range: "7d",
          sort_order: 1,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "t-other",
          name: "Secreto",
          type: "habit",
          chart_dashboard: "grid",
          chart_7d: "grid",
          chart_30d: "grid",
          chart_12m: "grid",
          chart_range: "7d",
          sort_order: 2,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
      entries: [
        {
          id: "e1",
          track_id: "t-num",
          value: 0.5,
          note: "secreto 1",
          timestamp: "2026-12-05T15:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "e2",
          track_id: "t-num",
          value: 1.25,
          note: "secreto 2",
          // 22:30 ART on 2026-12-05
          timestamp: "2026-12-06T01:30:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "e3-deleted",
          track_id: "t-num",
          value: 99,
          note: "borrada",
          timestamp: "2026-12-05T18:00:00.000Z",
          updated_at: 1000,
          deleted: 1,
        },
        {
          id: "e4-other",
          track_id: "t-other",
          value: null,
          note: "otro track",
          timestamp: "2026-12-05T18:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
      shares: [
        {
          id: "sh-num",
          track_id: "t-num",
          label: "Web",
          token: "pub_num_token",
          range: "7d",
          timezone: "UTC-3",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
    });

    // Query params must be ignored
    const res = await app.request(
      "/api/public/pub_num_token?range=12m&timezone=UTC"
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=300");

    const rawText = await res.text();
    expect(rawText).not.toContain("alice");
    expect(rawText).not.toContain("secreto");
    expect(rawText).not.toContain("Nota privada");
    expect(rawText).not.toContain("Secreto");

    const body = JSON.parse(rawText) as PublicSharePayload;
    expect(body.name).toBe("Agua");
    expect(body.type).toBe("numeric");
    expect(body.color).toBe("#0d6efd");
    expect(body.range).toBe("7d");
    expect(body.data).toHaveLength(7);
    expect(body.data[0]?.date).toBe("2026-11-29");
    expect(body.data[6]).toEqual({
      date: "2026-12-05",
      count: 2,
      total: 1.75,
    });
  });

  test("counts entries as total for habit and text tracks without exposing notes", async () => {
    const fixedNow = new Date("2026-12-05T12:00:00.000Z");
    const { app } = createTestApp(fixedNow);

    await syncPush(app, "alice", {
      tracks: [
        {
          id: "t-text",
          name: "Diario",
          type: "text",
          color: null,
          chart_dashboard: "bars",
          chart_7d: "bars",
          chart_30d: "bars",
          chart_12m: "bars",
          chart_range: "7d",
          sort_order: 1,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
      entries: [
        {
          id: "e1",
          track_id: "t-text",
          value: null,
          note: "Muy privado 1",
          timestamp: "2026-12-05T08:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "e2",
          track_id: "t-text",
          value: null,
          note: "Muy privado 2",
          timestamp: "2026-12-05T10:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
      shares: [
        {
          id: "sh-text",
          track_id: "t-text",
          label: "Blog",
          token: "pub_text_token",
          range: "30d",
          timezone: "UTC",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
    });

    const res = await app.request("/api/public/pub_text_token");
    expect(res.status).toBe(200);
    const body = (await res.json()) as PublicSharePayload;
    expect(body.data).toHaveLength(30);
    expect(body.data[29]).toEqual({
      date: "2026-12-05",
      count: 2,
      total: 2,
    });
  });

  test("returns 404 without public cache for unknown, deleted share, or deleted track", async () => {
    const { app } = createTestApp();

    await syncPush(app, "alice", {
      tracks: [
        {
          id: "t-alive",
          name: "Vivo",
          type: "habit",
          chart_dashboard: "grid",
          chart_7d: "grid",
          chart_30d: "grid",
          chart_12m: "grid",
          chart_range: "7d",
          sort_order: 1,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "t-dead",
          name: "Borrado",
          type: "habit",
          chart_dashboard: "grid",
          chart_7d: "grid",
          chart_30d: "grid",
          chart_12m: "grid",
          chart_range: "7d",
          sort_order: 2,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 1,
        },
      ],
      shares: [
        {
          id: "sh-deleted",
          track_id: "t-alive",
          label: "Revocado",
          token: "pub_deleted",
          range: "7d",
          timezone: "UTC",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 1,
        },
        {
          id: "sh-dead-track",
          track_id: "t-dead",
          label: "Track borrado",
          token: "pub_dead_track",
          range: "7d",
          timezone: "UTC",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
    });

    for (const token of ["pub_unknown", "pub_deleted", "pub_dead_track"]) {
      const res = await app.request(`/api/public/${token}`);
      expect(res.status).toBe(404);
      expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
      expect(res.headers.get("Cache-Control")).toBeNull();

      const svgRes = await app.request(`/api/public/${token}.svg`);
      expect(svgRes.status).toBe(404);
      expect(svgRes.headers.get("Access-Control-Allow-Origin")).toBe("*");
      expect(svgRes.headers.get("Cache-Control")).toBeNull();
    }
  });

  test("renders standalone SVG chart using track mode, range, timezone, and ignores query params", async () => {
    const fixedNow = new Date("2026-12-06T01:30:00.000Z"); // 2026-12-05 22:30 UTC-3
    const { app } = createTestApp(fixedNow);

    await syncPush(app, "alice", {
      tracks: [
        {
          id: "t-bars",
          name: "Agua",
          type: "numeric",
          description: "Nota privada",
          color: "#0d6efd",
          chart_dashboard: "bars",
          chart_7d: "bars",
          chart_30d: "line",
          chart_12m: "grid",
          chart_range: "7d",
          sort_order: 1,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "t-line-12m",
          name: "Peso",
          type: "numeric",
          color: "javascript:alert(1)",
          chart_dashboard: "line",
          chart_7d: "line",
          chart_30d: "line",
          chart_12m: "line",
          chart_range: "12m",
          sort_order: 2,
          created_at: "2026-01-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
      entries: [
        {
          id: "e1",
          track_id: "t-bars",
          value: 0.5,
          note: "secreto agua",
          timestamp: "2026-12-05T15:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "e2",
          track_id: "t-bars",
          value: 1.25,
          note: "secreto noche",
          timestamp: "2026-12-06T01:30:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "e3",
          track_id: "t-line-12m",
          value: 80,
          note: "enero 1",
          timestamp: "2026-01-05T10:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "e4",
          track_id: "t-line-12m",
          value: 78.5,
          note: "enero 2",
          timestamp: "2026-01-20T10:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "e5",
          track_id: "t-line-12m",
          value: 76,
          note: "dic",
          timestamp: "2026-12-05T10:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
      shares: [
        {
          id: "sh-bars",
          track_id: "t-bars",
          label: "Portfolio",
          token: "pub_bars_svg",
          range: "7d",
          timezone: "UTC-3",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "sh-line",
          track_id: "t-line-12m",
          label: "Progreso",
          token: "pub_line_svg",
          range: "12m",
          timezone: "UTC",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
    });

    // Query params must be ignored
    const barsRes = await app.request(
      "/api/public/pub_bars_svg.svg?mode=line&w=999&h=999&theme=dark"
    );
    expect(barsRes.status).toBe(200);
    expect(barsRes.headers.get("Content-Type")).toBe(
      "image/svg+xml; charset=utf-8"
    );
    expect(barsRes.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(barsRes.headers.get("Cache-Control")).toBe("public, max-age=300");
    expect(barsRes.headers.get("Content-Security-Policy")).toBe(
      "default-src 'none'; style-src 'unsafe-inline'"
    );

    const barsSvg = await barsRes.text();
    expect(barsSvg).toStartWith('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(barsSvg).toContain('viewBox="0 0 480 100"');
    expect(barsSvg).toContain("prefers-color-scheme:dark");
    expect(barsSvg).toContain('fill="#0d6efd"');
    expect(barsSvg).toContain("1.75");
    expect(barsSvg).not.toContain("<polyline");
    expect(barsSvg).not.toContain("alice");
    expect(barsSvg).not.toContain("secreto");
    expect(barsSvg).not.toContain("Nota privada");

    // 12m line chart uses monthly buckets, latest numeric value, and sanitizes invalid color
    const lineRes = await app.request("/api/public/pub_line_svg.svg");
    expect(lineRes.status).toBe(200);
    const lineSvg = await lineRes.text();
    expect(lineSvg).toContain("<polyline");
    expect(lineSvg).toContain("78.5");
    expect(lineSvg).not.toContain(": 80<");
    expect(lineSvg).not.toContain("javascript:");
    expect(lineSvg).toContain("var(--bs-primary)");
  });

  test("parses integrations and new share hash routes", () => {
    expect(parseSidaylogRoute("#/tracks/abc/integrations")).toEqual({
      page: "track-integrations",
      trackId: "abc",
    });
    expect(parseSidaylogRoute("#/tracks/abc/shares/new")).toEqual({
      page: "new-share",
      trackId: "abc",
    });
  });
});
