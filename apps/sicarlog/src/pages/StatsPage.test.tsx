import { afterEach, describe, expect, test } from "bun:test";
import { render, waitFor } from "@testing-library/react";
import {
  localDb,
  type ExpenseRecord,
  type RefillRecord,
  type VehicleRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import { StatsPage } from "./StatsPage.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "L/100km",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

afterEach(async () => {
  await Promise.all([localDb.refills.clear(), localDb.expenses.clear()]);
});

describe("StatsPage", () => {
  test("renders placeholder dash when there are no fuel logs", () => {
    const { getByText } = render(<StatsPage vehicle={vehicle} />);

    expect(getByText(t("avgConsumptionLabel", "L/100km"))).toBeDefined();
    expect(getByText("—")).toBeDefined();
    expect(getByText("0")).toBeDefined();
  });

  test("computes and renders fuel and expense statistics", async () => {
    const fuelLogs: RefillRecord[] = [
      {
        id: "r2",
        vehicle_id: "v1",
        date: "2026-03-10",
        odometer: 10500,
        volume: 40,
        total_cost: 60000,
        full_tank: 1,
        missed: 0,
        updated_at: 2000,
        deleted: 0,
        synced: 1,
      },
      {
        id: "r1",
        vehicle_id: "v1",
        date: "2026-03-01",
        odometer: 10000,
        volume: 35,
        total_cost: 50000,
        full_tank: 1,
        missed: 0,
        updated_at: 1000,
        deleted: 0,
        synced: 1,
      },
    ];
    const expenses: ExpenseRecord[] = [
      {
        id: "e1",
        vehicle_id: "v1",
        date: "2026-03-05",
        category: "repair",
        amount: 25000,
        description: "Brake pads",
        updated_at: 1500,
        deleted: 0,
        synced: 1,
      },
    ];
    await localDb.refills.bulkPut(fuelLogs);
    await localDb.expenses.bulkPut(expenses);

    const { getByText } = render(<StatsPage vehicle={vehicle} />);

    await waitFor(() => {
      expect(getByText("8")).toBeDefined();
    });
    expect(getByText("500 km")).toBeDefined();
    expect(getByText("75 L")).toBeDefined();
    expect(getByText("1")).toBeDefined();
  });
});
