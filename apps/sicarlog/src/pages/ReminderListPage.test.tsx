import { describe, expect, test } from "bun:test";
import { fireEvent, render } from "@testing-library/react";
import type { ReminderRecord, VehicleRecord } from "../db.ts";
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

describe("ReminderListPage", () => {
  test("renders empty state when there are no reminders", () => {
    const { getByText } = render(
      <ReminderListPage
        vehicle={vehicle}
        reminders={[]}
        currentOdometer={50000}
        onCompleteReminder={() => {}}
        onRemoveReminder={() => {}}
      />
    );

    expect(getByText(t("noReminders"))).toBeDefined();
  });

  test("groups active and completed reminders, shows count, and forwards callbacks", () => {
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
    const completedCalls: ReminderRecord[] = [];
    const removedCalls: ReminderRecord[] = [];

    const { getByText, getByLabelText, getAllByLabelText } = render(
      <ReminderListPage
        vehicle={vehicle}
        reminders={[active, completed]}
        currentOdometer={50000}
        onCompleteReminder={(r) => completedCalls.push(r)}
        onRemoveReminder={(r) => removedCalls.push(r)}
      />
    );

    expect(getByText("Oil change")).toBeDefined();
    expect(getByText(t("reminderCompletedHeading"))).toBeDefined();
    expect(getByText("Battery replacement")).toBeDefined();
    expect(getByText(t("remindersCount", 2))).toBeDefined();

    fireEvent.click(getByLabelText(t("completeReminderAction")));
    fireEvent.click(getAllByLabelText(t("deleteAction"))[1]!);

    expect(completedCalls).toEqual([active]);
    expect(removedCalls).toEqual([completed]);
  });
});
