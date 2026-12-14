import { describe, expect, test } from "bun:test";
import { fireEvent, render } from "@testing-library/react";
import type { ExpenseRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { ExpenseItem } from "./ExpenseItem.tsx";

function makeExpense(overrides: Partial<ExpenseRecord> = {}): ExpenseRecord {
  return {
    id: "exp-1",
    vehicle_id: "v1",
    date: "2026-03-10",
    category: "maintenance",
    amount: 45000,
    description: "Oil change",
    odometer: 52000,
    updated_at: 1000,
    deleted: 0,
    synced: 1,
    ...overrides,
  };
}

describe("ExpenseItem", () => {
  test("renders expense fields, optional metadata, edit link, and triggers onRemove", () => {
    const removed: ExpenseRecord[] = [];
    const expense = makeExpense({ synced: 0, user_id: "bob" });

    const { container, getByText, getByLabelText } = render(
      <table>
        <tbody>
          <ExpenseItem
            expense={expense}
            isShared={true}
            onRemove={(e) => removed.push(e)}
          />
        </tbody>
      </table>
    );

    expect(getByText("Oil change")).toBeDefined();
    expect(getByText(t("categoryMaintenance"))).toBeDefined();
    expect(container.textContent).toContain("bob");
    expect(container.textContent).toContain(t("localBadge"));
    expect(
      getByLabelText(t("editAction")).getAttribute("href")
    ).toBe("#/expenses/exp-1/edit");

    fireEvent.click(getByLabelText(t("deleteAction")));
    expect(removed).toEqual([expense]);
  });

  test("renders dash when odometer is missing", () => {
    const { getByText } = render(
      <table>
        <tbody>
          <ExpenseItem
            expense={makeExpense({ odometer: undefined })}
            onRemove={() => {}}
          />
        </tbody>
      </table>
    );

    expect(getByText("—")).toBeDefined();
  });
});
