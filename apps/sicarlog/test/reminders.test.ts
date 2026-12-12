import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createSyncRouter, openDatabase } from "@siloggers/core";
import type { ReminderRecord } from "../src/db.ts";
import {
  addMonthsISO,
  computeCompletedReminder,
  daysBetweenISO,
  evaluateReminder,
  getCurrentOdometer,
  sortEvaluatedReminders,
} from "../src/reminders.ts";
import { initSicarlogSchema, SICARLOG_SYNC_TABLES } from "../src/schema.ts";
import { parseRoute } from "../src/types.ts";

function makeReminder(overrides: Partial<ReminderRecord> = {}): ReminderRecord {
  return {
    id: "rem-1",
    vehicle_id: "v1",
    title: "Service",
    due_date: null,
    due_odometer: null,
    interval_months: null,
    interval_distance: null,
    notes: null,
    completed: 0,
    updated_at: 1000,
    deleted: 0,
    synced: 1,
    ...overrides,
  };
}

describe("reminders helpers", () => {
  test("addMonthsISO handles year rollover and month-end clamping", () => {
    expect(addMonthsISO("2026-03-15", 6)).toBe("2026-09-15");
    expect(addMonthsISO("2026-10-10", 6)).toBe("2027-04-10");
    expect(addMonthsISO("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsISO("2028-01-31", 1)).toBe("2028-02-29");
  });

  test("daysBetweenISO computes signed day differences", () => {
    expect(daysBetweenISO("2026-12-10", "2026-12-10")).toBe(0);
    expect(daysBetweenISO("2026-12-10", "2026-12-20")).toBe(10);
    expect(daysBetweenISO("2026-12-10", "2026-12-05")).toBe(-5);
  });

  test("getCurrentOdometer finds max across refills and expenses", () => {
    expect(getCurrentOdometer([], [])).toBeNull();
    expect(
      getCurrentOdometer(
        [{ odometer: 40000 }, { odometer: 42500 }],
        [{ odometer: null }, { odometer: 43100 }]
      )
    ).toBe(43100);
  });

  test("evaluateReminder picks the most urgent condition (whichever comes first)", () => {
    const rem = makeReminder({
      due_date: "2027-06-01",
      due_odometer: 50000,
      interval_months: 12,
      interval_distance: 10000,
    });

    const ok = evaluateReminder(rem, 45000, "2026-12-10", "km");
    expect(ok.status).toBe("ok");
    expect(ok.distanceRemaining).toBe(5000);
    expect(ok.isRecurring).toBe(true);

    const soonByDistance = evaluateReminder(rem, 49200, "2026-12-10", "km");
    expect(soonByDistance.status).toBe("soon");
    expect(soonByDistance.distanceStatus).toBe("soon");
    expect(soonByDistance.dateStatus).toBe("ok");

    const overdueByDistance = evaluateReminder(rem, 50500, "2026-12-10", "km");
    expect(overdueByDistance.status).toBe("overdue");
    expect(overdueByDistance.distanceRemaining).toBe(-500);

    const overdueByDate = evaluateReminder(rem, 45000, "2027-06-05", "km");
    expect(overdueByDate.status).toBe("overdue");
    expect(overdueByDate.daysRemaining).toBe(-4);
  });

  test("evaluateReminder marks completed reminders as completed", () => {
    const rem = makeReminder({
      due_date: "2025-01-01",
      completed: 1,
    });
    const evaluated = evaluateReminder(rem, 60000, "2026-12-10", "km");
    expect(evaluated.status).toBe("completed");
  });

  test("sortEvaluatedReminders orders overdue, soon, ok, then completed", () => {
    const items = [
      evaluateReminder(
        makeReminder({ id: "done", title: "Done", due_date: "2026-01-01", completed: 1 }),
        50000,
        "2026-12-10"
      ),
      evaluateReminder(
        makeReminder({ id: "ok", title: "OK", due_odometer: 60000 }),
        50000,
        "2026-12-10"
      ),
      evaluateReminder(
        makeReminder({ id: "soon", title: "Soon", due_odometer: 50500 }),
        50000,
        "2026-12-10"
      ),
      evaluateReminder(
        makeReminder({ id: "overdue", title: "Overdue", due_date: "2026-12-01" }),
        50000,
        "2026-12-10"
      ),
    ];

    const sorted = sortEvaluatedReminders(items);
    expect(sorted.map((s) => s.reminder.id)).toEqual([
      "overdue",
      "soon",
      "ok",
      "done",
    ]);
  });

  test("computeCompletedReminder marks one-off reminders complete", () => {
    const rem = makeReminder({
      due_date: "2026-12-15",
      due_odometer: null,
    });
    expect(computeCompletedReminder(rem, 50000, "2026-12-10")).toEqual({
      due_date: "2026-12-15",
      due_odometer: null,
      completed: 1,
    });
  });

  test("computeCompletedReminder reschedules recurring reminders", () => {
    const rem = makeReminder({
      due_date: "2026-12-01",
      due_odometer: 50000,
      interval_months: 12,
      interval_distance: 10000,
    });
    expect(computeCompletedReminder(rem, 50420, "2026-12-10")).toEqual({
      due_date: "2027-12-10",
      due_odometer: 60420,
      completed: 0,
    });
  });

  test("parseRoute handles reminder routes", () => {
    expect(parseRoute("#/reminders")).toEqual({ page: "reminders" });
    expect(parseRoute("#/reminders/new")).toEqual({ page: "add-reminder" });
    expect(parseRoute("#/reminders/rem-1/edit")).toEqual({
      page: "add-reminder",
      editId: "rem-1",
    });
  });
});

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
