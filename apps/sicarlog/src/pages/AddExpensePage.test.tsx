import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { format, parseISO } from "date-fns";
import { localDb, type ExpenseRecord, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { AddExpensePage } from "./AddExpensePage.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "L/100km",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

afterEach(async () => {
  await localDb.expenses.clear();
});

describe("AddExpensePage", () => {
  test("submits a new expense and ignores invalid amounts", async () => {
    const toasts: string[] = [];
    const { container } = render(
      <AddExpensePage vehicle={vehicle} onToast={(m) => toasts.push(m)} />
    );

    const form = container.querySelector("form")!;
    const desc = container.querySelector('input[name="description"]') as HTMLInputElement;
    const amount = container.querySelector('input[name="amount"]') as HTMLInputElement;
    const category = container.querySelector('select[name="category"]') as HTMLSelectElement;
    const date = container.querySelector('input[name="date"]') as HTMLInputElement;
    const odometer = container.querySelector('input[name="odometer"]') as HTMLInputElement;

    // Invalid amount (<= 0) is rejected
    fireEvent.change(desc, { target: { value: "Service" } });
    fireEvent.change(amount, { target: { value: "0" } });
    fireEvent.submit(form);
    expect(await localDb.expenses.count()).toBe(0);

    // Valid expense
    fireEvent.change(amount, { target: { value: "35000" } });
    fireEvent.change(category, { target: { value: "repair" } });
    fireEvent.change(date, { target: { value: "2026-04-01" } });
    fireEvent.change(odometer, { target: { value: "51000" } });
    fireEvent.submit(form);

    await waitFor(async () => {
      const expenses = await localDb.expenses.toArray();
      expect(expenses).toHaveLength(1);
      expect(expenses[0]).toMatchObject({
        vehicle_id: "v1",
        date: "2026-04-01",
        category: "repair",
        amount: 35000,
        odometer: 51000,
        description: "Service",
      });
    });
    expect(toasts).toEqual([t("expenseSavedToast")]);
    expect(window.location.hash).toBe("#/expenses");
  });

  test("prefills fields in edit mode and updates the existing record", async () => {
    const toasts: string[] = [];
    const initial: ExpenseRecord = {
      id: "e1",
      vehicle_id: "v1",
      date: "2026-03-10",
      category: "insurance",
      amount: 20000,
      description: "Monthly insurance",
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    };
    await localDb.expenses.put(initial);

    const { container } = render(
      <AddExpensePage
        vehicle={vehicle}
        editId="e1"
        onToast={(m) => toasts.push(m)}
      />
    );

    await waitFor(() => {
      expect(container.querySelector("form")).not.toBeNull();
    });

    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const updated = await localDb.expenses.get("e1");
      expect(updated?.odometer).toBeNull();
      expect(updated?.category).toBe("insurance");
      expect(updated?.synced).toBe(0);
      expect(toasts).toEqual([t("expenseSavedToast")]);
    });
    expect(window.location.hash).toBe("#/expenses");
  });

  test("normalizes ISO timestamp dates to YYYY-MM-DD in edit mode", async () => {
    const isoDate = "2026-03-10T14:00:00.000Z";
    const initial: ExpenseRecord = {
      id: "e-webhook",
      vehicle_id: "v1",
      date: isoDate,
      category: "tolls",
      amount: 1500,
      description: "Highway toll",
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    };
    await localDb.expenses.put(initial);

    const { container } = render(
      <AddExpensePage vehicle={vehicle} editId="e-webhook" onToast={() => {}} />
    );

    await waitFor(() => {
      expect(container.querySelector("form")).not.toBeNull();
    });

    const dateInput = container.querySelector(
      'input[name="date"]'
    ) as HTMLInputElement;
    expect(dateInput.value).toBe(format(parseISO(isoDate), "yyyy-MM-dd"));
  });
});
