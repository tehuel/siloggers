import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import {
  localDb,
  type ExpenseRecord,
  type RefillRecord,
  type ReminderRecord,
  type VehicleRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import { StatsPage } from "./StatsPage.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "L/100km",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

function makeReminder(overrides: Partial<ReminderRecord> = {}): ReminderRecord {
  return {
    id: "rem-1",
    vehicle_id: "v1",
    title: "Oil change",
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

afterEach(async () => {
  await Promise.all([
    localDb.refills.clear(),
    localDb.expenses.clear(),
    localDb.reminders.clear(),
  ]);
});

describe("StatsPage", () => {
  test("renders placeholder dash when there are no fuel logs", () => {
    const { getByText } = render(
      <StatsPage vehicle={vehicle} onToast={() => {}} />
    );

    expect(getByText(t("avgConsumptionLabel", "L/100km"))).toBeDefined();
    expect(getByText("—")).toBeDefined();
    expect(getByText("0")).toBeDefined();
    expect(getByText(t("noReminders"))).toBeDefined();
  });

  test("computes and renders fuel and expense statistics", async () => {
    const fuelLogs: RefillRecord[] = [
      {
        id: "r2",
        vehicle_id: "v1",
        date: "2026-03-10",
        odometer: 10500,
        volume: 40,
        total_cost: 60000,
        full_tank: 1,
        missed: 0,
        updated_at: 2000,
        deleted: 0,
        synced: 1,
      },
      {
        id: "r1",
        vehicle_id: "v1",
        date: "2026-03-01",
        odometer: 10000,
        volume: 35,
        total_cost: 50000,
        full_tank: 1,
        missed: 0,
        updated_at: 1000,
        deleted: 0,
        synced: 1,
      },
    ];
    const expenses: ExpenseRecord[] = [
      {
        id: "e1",
        vehicle_id: "v1",
        date: "2026-03-05",
        category: "repair",
        amount: 25000,
        description: "Brake pads",
        updated_at: 1500,
        deleted: 0,
        synced: 1,
      },
    ];
    await localDb.refills.bulkPut(fuelLogs);
    await localDb.expenses.bulkPut(expenses);

    const { getByText } = render(
      <StatsPage vehicle={vehicle} onToast={() => {}} />
    );

    await waitFor(() => {
      expect(getByText("8")).toBeDefined();
    });
    expect(getByText("500 km")).toBeDefined();
    expect(getByText("75 L")).toBeDefined();
    expect(getByText("1")).toBeDefined();
  });

  test("shows urgent reminders and completes a reminder in localDb", async () => {
    const toasts: string[] = [];
    const overdue = makeReminder({
      id: "rem-overdue",
      title: "Brake check",
      due_odometer: 49500,
    });
    const soon = makeReminder({
      id: "rem-soon",
      title: "Tire rotation",
      due_odometer: 50500,
    });
    const ok = makeReminder({
      id: "rem-ok",
      title: "Timing belt",
      due_odometer: 90000,
    });
    const done = makeReminder({
      id: "rem-done",
      title: "Wiper blades",
      due_date: "2020-01-01",
      completed: 1,
    });
    await localDb.refills.put({
      id: "r-odo",
      vehicle_id: "v1",
      date: "2026-03-10",
      odometer: 50000,
      volume: 40,
      total_cost: 60000,
      full_tank: 1,
      missed: 0,
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    });
    await localDb.reminders.bulkPut([ok, done, soon, overdue]);

    const { getByText, queryByText, getAllByLabelText } = render(
      <StatsPage vehicle={vehicle} onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect(getByText("Brake check")).toBeDefined();
    });
    expect(getByText("Tire rotation")).toBeDefined();
    expect(queryByText("Timing belt")).toBeNull();
    expect(queryByText("Wiper blades")).toBeNull();

    fireEvent.click(getAllByLabelText(t("completeReminderAction"))[0]!);
    await waitFor(async () => {
      const updated = await localDb.reminders.get("rem-overdue");
      expect(updated?.completed).toBe(1);
    });
    expect(toasts).toEqual([t("reminderCompletedToast")]);
  });
});
