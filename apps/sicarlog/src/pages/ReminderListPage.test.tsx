import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor, within } from "@testing-library/react";
import { commonT } from "@siloggers/core/i18n";
import { localDb, type ReminderRecord, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { ReminderListPage } from "./ReminderListPage.tsx";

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

afterEach(async () => {
  await Promise.all([
    localDb.reminders.clear(),
    localDb.refills.clear(),
    localDb.expenses.clear(),
    localDb.vehicle_members.clear(),
  ]);
});

describe("ReminderListPage", () => {
  test("renders empty state when there are no reminders", () => {
    const { getByText } = render(
      <ReminderListPage vehicle={vehicle} onToast={() => {}} />
    );

    expect(getByText(t("noReminders"))).toBeDefined();
  });

  test("groups active and completed reminders, completes, and soft-deletes after confirmation", async () => {
    const active = makeReminder({
      id: "r-active",
      title: "Oil change",
      due_odometer: 55000,
    });
    const completed = makeReminder({
      id: "r-done",
      title: "Battery replacement",
      due_date: "2026-01-10",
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
    await localDb.reminders.bulkPut([active, completed]);
    const toasts: string[] = [];

    const { getByText, getByLabelText, getAllByLabelText, getByRole } = render(
      <ReminderListPage vehicle={vehicle} onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect(getByText("Oil change")).toBeDefined();
    });
    expect(getByText(t("reminderCompletedHeading"))).toBeDefined();
    expect(getByText("Battery replacement")).toBeDefined();
    expect(getByText(t("remindersCount", 2))).toBeDefined();

    fireEvent.click(getByLabelText(t("completeReminderAction")));
    await waitFor(async () => {
      expect((await localDb.reminders.get("r-active"))?.completed).toBe(1);
    });

    fireEvent.click(getAllByLabelText(t("deleteAction"))[1]!);
    fireEvent.click(
      within(getByRole("dialog")).getByRole("button", {
        name: commonT("deleteAction"),
      })
    );
    await waitFor(async () => {
      expect((await localDb.reminders.get("r-done"))?.deleted).toBe(1);
    });
    expect(toasts).toEqual([
      t("reminderCompletedToast"),
      t("reminderDeletedToast"),
    ]);
  });
});
