import { describe, expect, test } from "bun:test";
import { fireEvent, render } from "@testing-library/react";
import type { ReminderRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { evaluateReminder } from "../reminders.ts";
import { formatNumber } from "../types.ts";
import { ReminderRow } from "./ReminderRow.tsx";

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

describe("ReminderRow", () => {
  test("renders overdue badge, notes, recurrence metadata, and action callbacks in full mode", () => {
    const completed: ReminderRecord[] = [];
    const removed: ReminderRecord[] = [];
    const rem = makeReminder({
      due_date: "2026-12-01",
      due_odometer: 49500,
      interval_months: 12,
      interval_distance: 10000,
      notes: "Use 5W-30 synthetic",
    });
    const evaluated = evaluateReminder(rem, 50000, "2026-12-10", "km");

    const { getByText, getByLabelText } = render(
      <ReminderRow
        evaluated={evaluated}
        distanceUnit="km"
        onComplete={(r) => completed.push(r)}
        onRemove={(r) => removed.push(r)}
      />
    );

    expect(getByText("Oil change")).toBeDefined();
    expect(getByText(t("reminderStatusOverdue"))).toBeDefined();
    expect(getByText("Use 5W-30 synthetic")).toBeDefined();
    expect(getByText(t("reminderEveryBoth", formatNumber(10000), "km", 12))).toBeDefined();

    fireEvent.click(getByLabelText(t("completeReminderAction")));
    fireEvent.click(getByLabelText(t("deleteAction")));
    expect(completed).toEqual([rem]);
    expect(removed).toEqual([rem]);
  });

  test("renders soon badge and hides secondary metadata and edit/delete actions in compact mode", () => {
    const rem = makeReminder({
      due_odometer: 50500,
      interval_distance: 10000,
      notes: "Hidden in compact",
    });
    const evaluated = evaluateReminder(rem, 50000, "2026-12-10", "km");

    const { getByText, queryByText, queryByLabelText } = render(
      <ReminderRow
        evaluated={evaluated}
        distanceUnit="km"
        compact
        onComplete={() => {}}
        onRemove={() => {}}
      />
    );

    expect(getByText(t("reminderStatusSoon"))).toBeDefined();
    expect(queryByText("Hidden in compact")).toBeNull();
    expect(queryByText(t("reminderEveryDistance", formatNumber(10000), "km"))).toBeNull();
    expect(queryByLabelText(t("editAction"))).toBeNull();
    expect(queryByLabelText(t("deleteAction"))).toBeNull();
    expect(queryByLabelText(t("completeReminderAction"))).not.toBeNull();
  });

  test("renders ok reminder without status badges", () => {
    const rem = makeReminder({ due_odometer: 60000 });
    const evaluated = evaluateReminder(rem, 50000, "2026-12-10", "km");

    const { getByText, queryByText } = render(
      <ReminderRow evaluated={evaluated} distanceUnit="km" />
    );

    expect(getByText("Oil change")).toBeDefined();
    expect(queryByText(t("reminderStatusOverdue"))).toBeNull();
    expect(queryByText(t("reminderStatusSoon"))).toBeNull();
  });

  test("applies completed styling and hides complete action when completed", () => {
    const rem = makeReminder({ due_date: "2026-01-15", completed: 1 });
    const evaluated = evaluateReminder(rem, 50000, "2026-12-10", "km");

    const { getByText, queryByLabelText } = render(
      <ReminderRow
        evaluated={evaluated}
        distanceUnit="km"
        onComplete={() => {}}
      />
    );

    expect(getByText("Oil change").className).toContain(
      "text-decoration-line-through"
    );
    expect(queryByLabelText(t("completeReminderAction"))).toBeNull();
  });
});
