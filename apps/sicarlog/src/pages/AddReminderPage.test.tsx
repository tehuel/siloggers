import { describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import type { ReminderRecord, SaveReminderInput, VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { addMonthsISO } from "../reminders.ts";
import { todayISO } from "../types.ts";
import { AddReminderPage } from "./AddReminderPage.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "L/100km",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

describe("AddReminderPage", () => {
  test("requires a due target or recurrence interval", async () => {
    const saved: Array<{ input: SaveReminderInput; id?: string }> = [];
    const { container, getByText } = render(
      <AddReminderPage
        vehicle={vehicle}
        currentOdometer={50000}
        onSaveReminder={async (input, id) => {
          saved.push({ input, id });
        }}
      />
    );

    fireEvent.change(container.querySelector('input[name="title"]')!, {
      target: { value: "Oil change" },
    });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(getByText(t("reminderTargetRequired"))).toBeDefined();
    });
    expect(saved).toHaveLength(0);
  });

  test("computes due_odometer and due_date from recurrence intervals", async () => {
    const saved: Array<{ input: SaveReminderInput; id?: string }> = [];
    const { container } = render(
      <AddReminderPage
        vehicle={vehicle}
        currentOdometer={50420}
        onSaveReminder={async (input, id) => {
          saved.push({ input, id });
        }}
      />
    );

    fireEvent.change(container.querySelector('input[name="title"]')!, {
      target: { value: "Annual service" },
    });
    fireEvent.change(
      container.querySelector('input[name="interval_distance"]')!,
      { target: { value: "10000" } }
    );
    fireEvent.change(container.querySelector('input[name="interval_months"]')!, {
      target: { value: "12" },
    });
    fireEvent.change(container.querySelector('input[name="notes"]')!, {
      target: { value: "Filters and oil" },
    });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(saved).toHaveLength(1);
    });
    expect(saved[0]).toEqual({
      input: {
        vehicle_id: "v1",
        title: "Annual service",
        due_date: addMonthsISO(todayISO(), 12),
        due_odometer: 60420,
        interval_months: 12,
        interval_distance: 10000,
        notes: "Filters and oil",
        completed: 0,
      },
      id: undefined,
    });
  });

  test("prefills fields in edit mode and submits initial reminder id", async () => {
    const saved: Array<{ input: SaveReminderInput; id?: string }> = [];
    const initial: ReminderRecord = {
      id: "rem-9",
      vehicle_id: "v1",
      title: "Tire rotation",
      due_date: "2027-06-01",
      due_odometer: 60000,
      interval_months: 6,
      interval_distance: 10000,
      notes: "Check alignment",
      completed: 0,
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    };

    const { container } = render(
      <AddReminderPage
        vehicle={vehicle}
        currentOdometer={50000}
        initialReminder={initial}
        onSaveReminder={async (input, id) => {
          saved.push({ input, id });
        }}
      />
    );

    expect(
      (container.querySelector('input[name="title"]') as HTMLInputElement).value
    ).toBe("Tire rotation");
    expect(
      (container.querySelector('input[name="due_date"]') as HTMLInputElement)
        .value
    ).toBe("2027-06-01");

    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(saved).toHaveLength(1);
    });
    expect(saved[0]?.id).toBe("rem-9");
    expect(saved[0]?.input).toEqual({
      vehicle_id: "v1",
      title: "Tire rotation",
      due_date: "2027-06-01",
      due_odometer: 60000,
      interval_months: 6,
      interval_distance: 10000,
      notes: "Check alignment",
      completed: 0,
    });
  });
});
