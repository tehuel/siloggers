import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor, within } from "@testing-library/react";
import { format, subDays } from "date-fns";
import { commonT } from "@siloggers/core/i18n";
import { localDb, type ExpenseRecord, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { formatCurrency } from "../types.ts";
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

  test("filters by time frame, resets page, updates summary, and handles empty period", async () => {
    const today = new Date();
    const expenses: ExpenseRecord[] = Array.from({ length: 12 }, (_, i) => {
      const idx = 12 - i;
      return {
        ...makeExpense(idx),
        date:
          idx === 12
            ? format(subDays(today, 2), "yyyy-MM-dd")
            : format(subDays(today, 45 + (12 - idx)), "yyyy-MM-dd"),
        amount: idx === 12 ? 3000 : 1000,
      };
    });
    await localDb.expenses.bulkPut(expenses);

    const { getByText, queryByText, getByRole, getAllByText, unmount } = render(
      <ExpenseListPage vehicle={vehicle} onToast={() => {}} />
    );

    // Total on All = 3000 + 11 * 1000 = 14000
    await waitFor(() => {
      expect(getByText("Expense 12")).toBeDefined();
    });
    expect(getByText(formatCurrency(14000))).toBeDefined();
    expect(getByText(t("summaryTotalLabel"))).toBeDefined();
    expect(getByText(t("summaryAverageLabel"))).toBeDefined();

    // Go to page 2, then filter to 7d — resets to page 1 and updates summary
    fireEvent.click(getByText(commonT("nextPage")));
    expect(getByText("Expense 1")).toBeDefined();

    fireEvent.click(getByRole("button", { name: commonT("timeFrame7d") }));
    expect(getByText("Expense 12")).toBeDefined();
    expect(queryByText("Expense 1")).toBeNull();
    expect(getAllByText(formatCurrency(3000)).length).toBeGreaterThanOrEqual(2);
    unmount();

    // Ancient expense shows empty time frame message on 12m
    await localDb.expenses.clear();
    await localDb.expenses.put({
      ...makeExpense(1),
      date: format(subDays(today, 400), "yyyy-MM-dd"),
    });
    const view2 = render(
      <ExpenseListPage vehicle={vehicle} onToast={() => {}} />
    );
    await waitFor(() => {
      expect(view2.getByText("Expense 1")).toBeDefined();
    });
    fireEvent.click(
      view2.getByRole("button", { name: commonT("timeFrame12m") })
    );
    expect(view2.getByText(t("noItemsInTimeFrame"))).toBeDefined();
  });
});
