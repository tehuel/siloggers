import { describe, expect, test } from "bun:test";
import { fireEvent, render } from "@testing-library/react";
import { format, subDays } from "date-fns";
import { commonT } from "@siloggers/core/i18n";
import type { RefillRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { formatCurrency } from "../types.ts";
import { FuelListPage } from "./FuelListPage.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "L/100km",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

function makeLog(i: number): RefillRecord {
  return {
    id: `r-${i}`,
    vehicle_id: "v1",
    date: "2026-03-10",
    odometer: 10000 + i * 400,
    volume: 40,
    total_cost: 60000,
    full_tank: 1,
    missed: 0,
    station: `Station ${i}`,
    updated_at: 1000 + i,
    deleted: 0,
    synced: 1,
  };
}

describe("FuelListPage", () => {
  test("renders empty state when there are no logs", () => {
    const { getByText } = render(
      <FuelListPage vehicle={vehicle} fuelLogs={[]} onRemoveRefill={() => {}} />
    );
    expect(getByText(t("noFuelLogs"))).toBeDefined();
  });

  test("paginates logs and forwards remove callback", () => {
    const logs = Array.from({ length: 12 }, (_, i) => makeLog(12 - i));
    const removed: RefillRecord[] = [];

    const { getByText, queryByText, getAllByLabelText } = render(
      <FuelListPage
        vehicle={vehicle}
        fuelLogs={logs}
        onRemoveRefill={(l) => removed.push(l)}
      />
    );

    expect(getByText("Station 12")).toBeDefined();
    expect(queryByText("Station 1")).toBeNull();

    fireEvent.click(getByText(commonT("nextPage")));
    expect(getByText("Station 1")).toBeDefined();

    fireEvent.click(getAllByLabelText(t("deleteAction"))[0]!);
    expect(removed).toHaveLength(1);
  });

  test("filters by time frame, resets page, updates summary without crossing boundary, and shows empty state", () => {
    const today = new Date();
    const recentLog: RefillRecord = {
      ...makeLog(2),
      id: "r-recent",
      date: format(subDays(today, 2), "yyyy-MM-dd"),
      odometer: 10500,
      volume: 40,
      total_cost: 60000,
      station: "Recent Station",
    };
    const oldLog: RefillRecord = {
      ...makeLog(1),
      id: "r-old",
      date: format(subDays(today, 20), "yyyy-MM-dd"),
      odometer: 10000,
      volume: 35,
      total_cost: 50000,
      station: "Old Station",
    };

    const { getByText, queryByText, getByRole, getAllByText, unmount } = render(
      <FuelListPage
        vehicle={vehicle}
        fuelLogs={[recentLog, oldLog]}
        onRemoveRefill={() => {}}
      />
    );

    // Default "All" shows summary with both refills and computed distance/consumption
    expect(getByText("500 km")).toBeDefined();
    expect(getByText("75 L")).toBeDefined();
    expect(getByText(formatCurrency(110000))).toBeDefined();
    expect(getByText("Recent Station")).toBeDefined();
    expect(getByText("Old Station")).toBeDefined();

    // Switching to 7d excludes the prior refill and does not compute consumption across the boundary
    fireEvent.click(getByRole("button", { name: commonT("timeFrame7d") }));
    expect(getByText("Recent Station")).toBeDefined();
    expect(queryByText("Old Station")).toBeNull();
    expect(getByText("0 km")).toBeDefined();
    expect(getByText("40 L")).toBeDefined();
    expect(getAllByText(formatCurrency(60000)).length).toBeGreaterThanOrEqual(2);
    unmount();

    // Shows empty period state when nothing falls inside the selected time frame
    const olderOnly: RefillRecord[] = [
      {
        ...oldLog,
        date: format(subDays(today, 400), "yyyy-MM-dd"),
        station: "Ancient Station",
      },
    ];
    const view2 = render(
      <FuelListPage
        vehicle={vehicle}
        fuelLogs={olderOnly}
        onRemoveRefill={() => {}}
      />
    );
    fireEvent.click(
      view2.getByRole("button", { name: commonT("timeFrame12m") })
    );
    expect(view2.getByText(t("noItemsInTimeFrame"))).toBeDefined();
  });
});
