import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createSyncRouter, openDatabase } from "@siloggers/core";
import { initSicarlogSchema, SICARLOG_SYNC_TABLES } from "../src/schema.ts";
import { createSicarlogWebhookRouter } from "../src/webhooks.ts";

function createTestApp() {
  const db = openDatabase(":memory:");
  initSicarlogSchema(db);
  const app = new Hono()
    .route("/api", createSyncRouter(db, SICARLOG_SYNC_TABLES))
    .route("/api/hooks", createSicarlogWebhookRouter(db));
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

describe("sicarlog webhooks", () => {
  test("syncs webhooks create and soft-delete through /api/sync", async () => {
    const { app } = createTestApp();

    const createRes = await syncPush(app, "alice", {
      vehicles: [
        {
          id: "v-1",
          name: "Corolla",
          consumption_unit: "L/100km",
          updated_at: 1000,
          deleted: 0,
        },
      ],
      webhooks: [
        {
          id: "wh-1",
          vehicle_id: "v-1",
          label: "Peaje autopista",
          token: "tok_toll_12345678901234567890123",
          target: "expense",
          defaults_json: JSON.stringify({
            category: "tolls",
            amount: 1500,
            description: "Peaje Panamericana",
          }),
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
          vehicle_id: "v-1",
          label: "Peaje autopista",
          token: "tok_toll_12345678901234567890123",
          target: "expense",
          defaults_json: null,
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

  test("triggers expense and refill webhooks with defaults, overrides, and user isolation", async () => {
    const { app } = createTestApp();

    await syncPush(app, "alice", {
      vehicles: [
        {
          id: "v-1",
          name: "Corolla",
          consumption_unit: "L/100km",
          updated_at: 1000,
          deleted: 0,
        },
      ],
      webhooks: [
        {
          id: "wh-exp",
          vehicle_id: "v-1",
          label: "Peaje botón",
          token: "tok_expense",
          target: "expense",
          defaults_json: JSON.stringify({
            category: "tolls",
            amount: 1200,
            description: "Peaje",
          }),
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "wh-ref",
          vehicle_id: "v-1",
          label: "Carga YPF",
          token: "tok_refill",
          target: "refill",
          defaults_json: JSON.stringify({
            fuel_type: "premium",
            station: "YPF",
            full_tank: true,
          }),
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
    });

    // Expense with empty body uses preconfigured defaults
    const expRes = await app.request("/api/hooks/tok_expense", {
      method: "POST",
    });
    expect(expRes.status).toBe(201);
    expect(await expRes.json()).toMatchObject({
      vehicle_id: "v-1",
      target: "expense",
    });

    // Expense with JSON override
    const expOverride = await app.request("/api/hooks/tok_expense", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: 2500,
        description: "Peaje hora pico",
        odometer: 45120,
        date: "2026-12-01T14:00:00.000Z",
      }),
    });
    expect(expOverride.status).toBe(201);
    expect(await expOverride.json()).toMatchObject({
      vehicle_id: "v-1",
      target: "expense",
      date: "2026-12-01T14:00:00.000Z",
    });

    // Refill via Bearer auth merging body + defaults
    const refRes = await app.request("/api/hooks", {
      method: "POST",
      headers: {
        Authorization: "Bearer tok_refill",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        odometer: 45200,
        volume: 42.5,
        total_cost: 68000,
        missed: true,
        latitude: -34.6037,
        longitude: -58.3816,
        notes: "Viaje",
      }),
    });
    expect(refRes.status).toBe(201);
    expect(await refRes.json()).toMatchObject({
      vehicle_id: "v-1",
      target: "refill",
    });

    // Verify synced rows for alice and isolation for bob
    const aliceSync = await app.request("/api/sync", {
      headers: { "Remote-User": "alice" },
    });
    const aliceData = (await aliceSync.json()) as {
      tables: {
        expenses: Array<{ amount: number; description: string; odometer: number | null }>;
        refills: Array<{
          odometer: number;
          volume: number;
          total_cost: number;
          full_tank: number;
          fuel_type: string;
          station: string;
          notes: string;
        }>;
      };
    };
    expect(aliceData.tables.expenses).toHaveLength(2);
    expect(aliceData.tables.refills).toHaveLength(1);
    expect(aliceData.tables.refills[0]).toMatchObject({
      odometer: 45200,
      volume: 42.5,
      total_cost: 68000,
      full_tank: 1,
      missed: 1,
      fuel_type: "premium",
      station: "YPF",
      latitude: -34.6037,
      longitude: -58.3816,
      notes: "Viaje",
    });

    const bobSync = await app.request("/api/sync", {
      headers: { "Remote-User": "bob" },
    });
    const bobData = (await bobSync.json()) as {
      tables: { expenses: unknown[]; refills: unknown[]; webhooks: unknown[] };
    };
    expect(bobData.tables.expenses).toHaveLength(0);
    expect(bobData.tables.refills).toHaveLength(0);
    expect(bobData.tables.webhooks).toHaveLength(0);
  });

  test("returns 400 on invalid payloads and 404 on unknown or soft-deleted webhook/vehicle", async () => {
    const { app } = createTestApp();

    await syncPush(app, "alice", {
      vehicles: [
        {
          id: "v-1",
          name: "Corolla",
          consumption_unit: "L/100km",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "v-del",
          name: "Viejo",
          consumption_unit: "L/100km",
          updated_at: 1000,
          deleted: 1,
        },
      ],
      webhooks: [
        {
          id: "wh-exp",
          vehicle_id: "v-1",
          label: "Gasto vacío",
          token: "tok_exp_empty",
          target: "expense",
          defaults_json: null,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "wh-ref",
          vehicle_id: "v-1",
          label: "Carga vacía",
          token: "tok_ref_empty",
          target: "refill",
          defaults_json: null,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
        {
          id: "wh-del",
          vehicle_id: "v-1",
          label: "Borrado",
          token: "tok_deleted",
          target: "expense",
          defaults_json: JSON.stringify({
            category: "tolls",
            amount: 500,
            description: "Peaje",
          }),
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 1,
        },
        {
          id: "wh-dead-v",
          vehicle_id: "v-del",
          label: "Vehículo borrado",
          token: "tok_dead_vehicle",
          target: "expense",
          defaults_json: JSON.stringify({
            category: "tolls",
            amount: 500,
            description: "Peaje",
          }),
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: 1000,
          deleted: 0,
        },
      ],
    });

    // 400: expense missing required fields
    expect(
      (await app.request("/api/hooks/tok_exp_empty", { method: "POST" })).status
    ).toBe(400);

    // 400: expense invalid category
    expect(
      (
        await app.request("/api/hooks/tok_exp_empty", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category: "invalid",
            amount: 100,
            description: "Test",
          }),
        })
      ).status
    ).toBe(400);

    // 400: refill missing odometer/volume/total_cost
    expect(
      (await app.request("/api/hooks/tok_ref_empty", { method: "POST" })).status
    ).toBe(400);

    // 400: refill invalid fuel_type
    expect(
      (
        await app.request("/api/hooks/tok_ref_empty", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            odometer: 1000,
            volume: 40,
            total_cost: 50000,
            fuel_type: "diesel",
          }),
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

    // 404: active webhook pointing to soft-deleted vehicle
    expect(
      (await app.request("/api/hooks/tok_dead_vehicle", { method: "POST" })).status
    ).toBe(404);
  });
});
