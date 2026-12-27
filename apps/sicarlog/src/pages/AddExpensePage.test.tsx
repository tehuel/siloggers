import { describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { format, parseISO } from "date-fns";
import type { ExpenseRecord, SaveExpenseInput, VehicleRecord } from "../db.ts";
import { AddExpensePage } from "./AddExpensePage.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "L/100km",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

describe("AddExpensePage", () => {
  test("submits a new expense and ignores invalid amounts", async () => {
    const saved: Array<{ input: SaveExpenseInput; id?: string }> = [];
    const { container } = render(
      <AddExpensePage
        vehicle={vehicle}
        onSaveExpense={async (input, id) => {
          saved.push({ input, id });
        }}
      />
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
    expect(saved).toHaveLength(0);

    // Valid expense
    fireEvent.change(amount, { target: { value: "35000" } });
    fireEvent.change(category, { target: { value: "repair" } });
    fireEvent.change(date, { target: { value: "2026-04-01" } });
    fireEvent.change(odometer, { target: { value: "51000" } });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(saved).toHaveLength(1);
    });
    expect(saved[0]).toEqual({
      input: {
        vehicle_id: "v1",
        date: "2026-04-01",
        category: "repair",
        amount: 35000,
        odometer: 51000,
        description: "Service",
      },
      id: undefined,
    });
  });

  test("prefills fields in edit mode and passes initial expense id", async () => {
    const saved: Array<{ input: SaveExpenseInput; id?: string }> = [];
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

    const { container } = render(
      <AddExpensePage
        vehicle={vehicle}
        initialExpense={initial}
        onSaveExpense={async (input, id) => {
          saved.push({ input, id });
        }}
      />
    );

    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(saved).toHaveLength(1);
    });
    expect(saved[0]?.id).toBe("e1");
    expect(saved[0]?.input.odometer).toBeNull();
    expect(saved[0]?.input.category).toBe("insurance");
  });

  test("normalizes ISO timestamp dates to YYYY-MM-DD in edit mode", () => {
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

    const { container } = render(
      <AddExpensePage
        vehicle={vehicle}
        initialExpense={initial}
        onSaveExpense={async () => {}}
      />
    );

    const dateInput = container.querySelector(
      'input[name="date"]'
    ) as HTMLInputElement;
    expect(dateInput.value).toBe(format(parseISO(isoDate), "yyyy-MM-dd"));
  });
});
