import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor, within } from "@testing-library/react";
import { commonT } from "@siloggers/core/i18n";
import { localDb, type ExpenseRecord, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { ExpenseListPage } from "./ExpenseListPage.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "L/100km",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

function makeExpense(i: number): ExpenseRecord {
  return {
    id: `e-${i}`,
    vehicle_id: "v1",
    date: `2026-03-${String(i).padStart(2, "0")}`,
    category: "maintenance",
    amount: 1000 * i,
    description: `Expense ${i}`,
    updated_at: 1000 + i,
    deleted: 0,
    synced: 1,
  };
}

afterEach(async () => {
  await Promise.all([localDb.expenses.clear(), localDb.vehicle_members.clear()]);
});

describe("ExpenseListPage", () => {
  test("renders empty state when there are no expenses", () => {
    const { getByText } = render(
      <ExpenseListPage vehicle={vehicle} onToast={() => {}} />
    );
    expect(getByText(t("noExpenses"))).toBeDefined();
  });

  test("paginates expenses and soft-deletes after confirmation", async () => {
    const expenses = Array.from({ length: 12 }, (_, i) => makeExpense(12 - i));
    await localDb.expenses.bulkPut(expenses);
    const toasts: string[] = [];

    const { getByText, queryByText, getAllByLabelText, getByRole } = render(
      <ExpenseListPage vehicle={vehicle} onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect(getByText("Expense 12")).toBeDefined();
    });
    expect(queryByText("Expense 1")).toBeNull();

    fireEvent.click(getByText(commonT("nextPage")));
    expect(getByText("Expense 1")).toBeDefined();

    fireEvent.click(getAllByLabelText(t("deleteAction"))[0]!);
    fireEvent.click(
      within(getByRole("dialog")).getByRole("button", {
        name: commonT("deleteAction"),
      })
    );

    await waitFor(async () => {
      const deleted = await localDb.expenses.get("e-2");
      expect(deleted?.deleted).toBe(1);
    });
    expect(toasts).toEqual([t("expenseDeletedToast")]);
  });
});
