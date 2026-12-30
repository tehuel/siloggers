import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { addMonths, format } from "date-fns";
import { localDb, type ReminderRecord, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { AddReminderPage } from "./AddReminderPage.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "L/100km",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

afterEach(async () => {
  await Promise.all([
    localDb.reminders.clear(),
    localDb.refills.clear(),
    localDb.expenses.clear(),
  ]);
});

describe("AddReminderPage", () => {
  test("requires a due target or recurrence interval", async () => {
    const { container, getByText } = render(
      <AddReminderPage vehicle={vehicle} onToast={() => {}} />
    );

    fireEvent.change(container.querySelector('input[name="title"]')!, {
      target: { value: "Oil change" },
    });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(getByText(t("reminderTargetRequired"))).toBeDefined();
    });
    expect(await localDb.reminders.count()).toBe(0);
  });

  test("computes due_odometer and due_date from recurrence intervals", async () => {
    await localDb.refills.put({
      id: "r-odo",
      vehicle_id: "v1",
      date: "2026-03-10",
      odometer: 50420,
      volume: 40,
      total_cost: 60000,
      full_tank: 1,
      missed: 0,
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    });
    const toasts: string[] = [];
    const { container, getByText } = render(
      <AddReminderPage vehicle={vehicle} onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect(getByText(t("currentOdometerHint", "50,420", "km"))).toBeDefined();
    });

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

    await waitFor(async () => {
      const reminders = await localDb.reminders.toArray();
      expect(reminders).toHaveLength(1);
      expect(reminders[0]).toMatchObject({
        vehicle_id: "v1",
        title: "Annual service",
        due_date: format(addMonths(new Date(), 12), "yyyy-MM-dd"),
        due_odometer: 60420,
        interval_months: 12,
        interval_distance: 10000,
        notes: "Filters and oil",
        completed: 0,
      });
    });
    expect(toasts).toEqual([t("reminderSavedToast")]);
    expect(window.location.hash).toBe("#/reminders");
  });

  test("prefills fields in edit mode and updates the existing record", async () => {
    const toasts: string[] = [];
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
    await localDb.reminders.put(initial);

    const { container } = render(
      <AddReminderPage
        vehicle={vehicle}
        editId="rem-9"
        onToast={(m) => toasts.push(m)}
      />
    );

    await waitFor(() => {
      expect(container.querySelector("form")).not.toBeNull();
    });
    expect(
      (container.querySelector('input[name="title"]') as HTMLInputElement).value
    ).toBe("Tire rotation");
    expect(
      (container.querySelector('input[name="due_date"]') as HTMLInputElement)
        .value
    ).toBe("2027-06-01");

    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const updated = await localDb.reminders.get("rem-9");
      expect(updated).toMatchObject({
        vehicle_id: "v1",
        title: "Tire rotation",
        due_date: "2027-06-01",
        due_odometer: 60000,
        interval_months: 6,
        interval_distance: 10000,
        notes: "Check alignment",
        completed: 0,
        synced: 0,
      });
    });
    expect(toasts).toEqual([t("reminderSavedToast")]);
    expect(window.location.hash).toBe("#/reminders");
  });
});
