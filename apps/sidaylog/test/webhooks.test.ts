import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createSyncRouter, openDatabase } from "@siloggers/core";
import { initSidaylogSchema, SIDAYLOG_SYNC_TABLES } from "../src/schema.ts";
import { createSidaylogWebhookRouter } from "../src/webhooks.ts";

function createTestApp() {
  const db = openDatabase(":memory:");
  initSidaylogSchema(db);
  const app = new Hono()
    .route("/api", createSyncRouter(db, SIDAYLOG_SYNC_TABLES))
    .route("/api/hooks", createSidaylogWebhookRouter(db));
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

describe("sidaylog webhooks", () => {
  test("syncs webhooks create and soft-delete through /api/sync", async () => {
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
      webhooks: [
        {
          id: "wh-1",
          track_id: "t-habit",
          label: "Botón cocina",
          token: "tok_habit_1234567890123456789012",
          default_value: null,
          default_note: "Vaso",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
    });
    expect(createRes.status).toBe(200);
    const created = (await createRes.json()) as {
      tables: { webhooks: Array<{ id: string; deleted: number }> };
    };
    expect(created.tables.webhooks).toHaveLength(1);
    expect(created.tables.webhooks[0]?.deleted).toBe(0);

    const deleteRes = await syncPush(app, "alice", {
      webhooks: [
        {
          id: "wh-1",
          track_id: "t-habit",
          label: "Botón cocina",
          token: "tok_habit_1234567890123456789012",
          default_value: null,
          default_note: "Vaso",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 2000,
          deleted: 1,
        },
      ],
    });
    expect(deleteRes.status).toBe(200);
    const deleted = (await deleteRes.json()) as {
      tables: { webhooks: Array<{ id: string; deleted: number }> };
    };
    expect(deleted.tables.webhooks[0]?.deleted).toBe(1);
  });

  test("triggers habit, numeric, and text webhooks with defaults and JSON overrides", async () => {
    const { app } = createTestApp();

    await syncPush(app, "alice", {
      tracks: [
        {
          id: "t-habit",
          name: "Meditar",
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
          id: "t-num",
          name: "Agua",
          type: "numeric",
          chart_dashboard: "bars",
          chart_7d: "bars",
          chart_30d: "bars",
          chart_12m: "bars",
          chart_range: "7d",
          sort_order: 2,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "t-text",
          name: "Diario",
          type: "text",
          chart_dashboard: "grid",
          chart_7d: "grid",
          chart_30d: "grid",
          chart_12m: "grid",
          chart_range: "7d",
          sort_order: 3,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
      webhooks: [
        {
          id: "wh-habit",
          track_id: "t-habit",
          label: "Botón meditar",
          token: "tok_habit",
          default_value: 99,
          default_note: "Mañana",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "wh-num",
          track_id: "t-num",
          label: "Botón vaso",
          token: "tok_num",
          default_value: 0.25,
          default_note: "Vaso",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "wh-text",
          track_id: "t-text",
          label: "Nota rápida",
          token: "tok_text",
          default_value: null,
          default_note: "Checkpoint",
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
    });

    // Habit with empty body ignores value and uses default note
    const habitRes = await app.request("/api/hooks/tok_habit", {
      method: "POST",
    });
    expect(habitRes.status).toBe(201);
    const habitEntry = (await habitRes.json()) as {
      id: string;
      track_id: string;
      value: number | null;
      note: string | null;
      timestamp: string;
    };
    expect(habitEntry.track_id).toBe("t-habit");
    expect(habitEntry.value).toBeNull();
    expect(habitEntry.note).toBe("Mañana");

    // Numeric with empty body uses default_value
    const numDefaultRes = await app.request("/api/hooks/tok_num", {
      method: "POST",
    });
    expect(numDefaultRes.status).toBe(201);
    expect(await numDefaultRes.json()).toMatchObject({
      track_id: "t-num",
      value: 0.25,
      note: "Vaso",
    });

    // Numeric with JSON override + Bearer auth + custom timestamp
    const numOverrideRes = await app.request("/api/hooks", {
      method: "POST",
      headers: {
        Authorization: "Bearer tok_num",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        value: 0.5,
        note: "Botella",
        timestamp: "2026-12-01T12:30:00.000Z",
      }),
    });
    expect(numOverrideRes.status).toBe(201);
    expect(await numOverrideRes.json()).toMatchObject({
      track_id: "t-num",
      value: 0.5,
      note: "Botella",
      timestamp: "2026-12-01T12:30:00.000Z",
    });

    // Text with empty body uses default_note
    const textDefaultRes = await app.request("/api/hooks/tok_text", {
      method: "POST",
    });
    expect(textDefaultRes.status).toBe(201);
    expect(await textDefaultRes.json()).toMatchObject({
      track_id: "t-text",
      value: null,
      note: "Checkpoint",
    });

    // Entries appear in alice's sync pull and NOT in bob's
    const aliceSync = await app.request("/api/sync", {
      headers: { "Remote-User": "alice" },
    });
    const aliceData = (await aliceSync.json()) as {
      tables: { entries: unknown[] };
    };
    expect(aliceData.tables.entries).toHaveLength(4);

    const bobSync = await app.request("/api/sync", {
      headers: { "Remote-User": "bob" },
    });
    const bobData = (await bobSync.json()) as {
      tables: { entries: unknown[]; webhooks: unknown[] };
    };
    expect(bobData.tables.entries).toHaveLength(0);
    expect(bobData.tables.webhooks).toHaveLength(0);
  });

  test("returns 400 on invalid payloads and 404 on unknown or soft-deleted webhook/track", async () => {
    const { app } = createTestApp();

    await syncPush(app, "alice", {
      tracks: [
        {
          id: "t-num",
          name: "Peso",
          type: "numeric",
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
          id: "t-text",
          name: "Notas",
          type: "text",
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
        {
          id: "t-deleted",
          name: "Eliminado",
          type: "habit",
          chart_dashboard: "grid",
          chart_7d: "grid",
          chart_30d: "grid",
          chart_12m: "grid",
          chart_range: "7d",
          sort_order: 3,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 1,
        },
      ],
      webhooks: [
        {
          id: "wh-num-nodef",
          track_id: "t-num",
          label: "Sin default",
          token: "tok_num_nodef",
          default_value: null,
          default_note: null,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "wh-text-nodef",
          track_id: "t-text",
          label: "Texto sin default",
          token: "tok_text_nodef",
          default_value: null,
          default_note: null,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "wh-deleted",
          track_id: "t-num",
          label: "Borrado",
          token: "tok_deleted",
          default_value: 1,
          default_note: null,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 1,
        },
        {
          id: "wh-dead-track",
          track_id: "t-deleted",
          label: "Track borrado",
          token: "tok_dead_track",
          default_value: null,
          default_note: null,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
    });

    // 400: numeric without value
    expect(
      (await app.request("/api/hooks/tok_num_nodef", { method: "POST" })).status
    ).toBe(400);

    // 400: numeric with string value
    expect(
      (
        await app.request("/api/hooks/tok_num_nodef", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ value: "abc" }),
        })
      ).status
    ).toBe(400);

    // 400: text without note
    expect(
      (await app.request("/api/hooks/tok_text_nodef", { method: "POST" })).status
    ).toBe(400);

    // 400: invalid timestamp
    expect(
      (
        await app.request("/api/hooks/tok_num_nodef", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ value: 70, timestamp: "not-a-date" }),
        })
      ).status
    ).toBe(400);

    // 404: unknown token
    expect(
      (await app.request("/api/hooks/unknown_tok", { method: "POST" })).status
    ).toBe(404);

    // 404: soft-deleted webhook
    expect(
      (await app.request("/api/hooks/tok_deleted", { method: "POST" })).status
    ).toBe(404);

    // 404: active webhook pointing to soft-deleted track
    expect(
      (await app.request("/api/hooks/tok_dead_track", { method: "POST" })).status
    ).toBe(404);
  });
});
