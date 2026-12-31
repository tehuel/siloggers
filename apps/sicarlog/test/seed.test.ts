import { describe, expect, test } from "bun:test";
import { format } from "date-fns";
import { openDatabase } from "@siloggers/core";
import type {
  ExpenseRecord,
  RefillRecord,
  ReminderRecord,
  VehicleMemberRecord,
  VehicleRecord,
  WebhookRecord,
} from "../src/db.ts";
import { evaluateReminder, getCurrentOdometer } from "../src/reminders.ts";
import { seedSicarlog } from "../src/seed.ts";
import { createSicarlogApp } from "../src/server.ts";
import { calcVehicleStats } from "../src/stats.ts";

const FIXED_NOW = new Date("2026-12-28T15:00:00.000Z");

describe("seedSicarlog", () => {
  test("seeds realistic data accessible via sync API with stats and all reminder states", async () => {
    const db = openDatabase(":memory:");
    const app = createSicarlogApp(db);

    const summary = seedSicarlog(db, "demo", FIXED_NOW);
    expect(summary).toEqual({
      vehicles: 2,
      vehicleMembers: 1,
      refills: 18,
      expenses: 11,
      webhooks: 2,
      reminders: 5,
    });

    const res = await app.request("/api/sync", {
      headers: { "Remote-User": "demo" },
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      tables: {
        vehicles: VehicleRecord[];
        vehicle_members: VehicleMemberRecord[];
        refills: RefillRecord[];
        expenses: ExpenseRecord[];
        webhooks: WebhookRecord[];
        reminders: ReminderRecord[];
      };
    };

    expect(data.tables.vehicles).toHaveLength(summary.vehicles);
    expect(data.tables.vehicle_members).toHaveLength(summary.vehicleMembers);
    expect(data.tables.refills).toHaveLength(summary.refills);
    expect(data.tables.expenses).toHaveLength(summary.expenses);
    expect(data.tables.webhooks).toHaveLength(summary.webhooks);
    expect(data.tables.reminders).toHaveLength(summary.reminders);

    const today = format(FIXED_NOW, "yyyy-MM-dd");
    const reminderStatuses = new Set(
      data.tables.reminders.map((reminder) => {
        const vehicle = data.tables.vehicles.find((v) => v.id === reminder.vehicle_id);
        const vehicleRefills = data.tables.refills.filter((r) => r.vehicle_id === reminder.vehicle_id);
        const vehicleExpenses = data.tables.expenses.filter((e) => e.vehicle_id === reminder.vehicle_id);
        const currentOdometer = getCurrentOdometer(vehicleRefills, vehicleExpenses);
        const distanceUnit = vehicle?.consumption_unit === "MPG" ? "mi" : "km";
        return evaluateReminder(reminder, currentOdometer, today, distanceUnit).status;
      })
    );
    expect(reminderStatuses).toEqual(new Set(["overdue", "soon", "ok", "completed"]));

    for (const vehicle of data.tables.vehicles) {
      const vehicleRefills = data.tables.refills
        .filter((r) => r.vehicle_id === vehicle.id)
        .sort((a, b) => b.odometer - a.odometer);
      const vehicleExpenses = data.tables.expenses.filter((e) => e.vehicle_id === vehicle.id);
      const stats = calcVehicleStats(vehicleRefills, vehicleExpenses, vehicle.consumption_unit);
      expect(stats.avgConsumption).not.toBeNull();
      expect(stats.totalDistance).toBeGreaterThan(0);
    }
    const collabRes = await app.request("/api/sync", {
      headers: { "Remote-User": "colaborador" },
    });
    expect(collabRes.status).toBe(200);
    const collabData = (await collabRes.json()) as {
      tables: {
        vehicles: VehicleRecord[];
      };
    };
    expect(collabData.tables.vehicles).toHaveLength(1);
    expect(collabData.tables.vehicles[0]?.name).toBe("Toyota Corolla");

    const hookRes = await app.request("/public/hooks/seed-demo-sicarlog-peaje", {
      method: "POST",
    });
    expect(hookRes.status).toBe(201);
  });

  test("is idempotent when run twice for the same user", () => {
    const db = openDatabase(":memory:");
    seedSicarlog(db, "demo", FIXED_NOW);
    seedSicarlog(db, "demo", new Date("2026-12-29T15:00:00.000Z"));

    const count = (table: string) =>
      db.query<{ c: number }, []>(`SELECT COUNT(*) AS c FROM ${table}`).get()?.c;

    expect(count("vehicles")).toBe(2);
    expect(count("vehicle_members")).toBe(1);
    expect(count("refills")).toBe(18);
    expect(count("expenses")).toBe(11);
    expect(count("webhooks")).toBe(2);
    expect(count("reminders")).toBe(5);
  });

  test("isolates seeded data per user", async () => {
    const db = openDatabase(":memory:");
    const app = createSicarlogApp(db);

    seedSicarlog(db, "alice", FIXED_NOW);
    seedSicarlog(db, "bob", FIXED_NOW);

    for (const user of ["alice", "bob"]) {
      const res = await app.request("/api/sync", {
        headers: { "Remote-User": user },
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as {
        tables: {
          vehicles: Array<{ user_id: string }>;
          vehicle_members: Array<{ user_id: string }>;
          refills: Array<{ user_id: string }>;
          expenses: Array<{ user_id: string }>;
          webhooks: Array<{ user_id: string }>;
          reminders: Array<{ user_id: string }>;
        };
      };
      expect(data.tables.vehicles).toHaveLength(2);
      expect(data.tables.vehicle_members).toHaveLength(1);
      expect(data.tables.refills).toHaveLength(18);
      expect(data.tables.expenses).toHaveLength(11);
      expect(data.tables.webhooks).toHaveLength(2);
      expect(data.tables.reminders).toHaveLength(5);
      expect(data.tables.vehicles.every((v) => v.user_id === user)).toBe(true);
      expect(data.tables.webhooks.every((w) => w.user_id === user)).toBe(true);
    }
  });
});
