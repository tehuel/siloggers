import { describe, expect, test } from "bun:test";
import { fireEvent, render } from "@testing-library/react";
import { commonT } from "@siloggers/core/i18n";
import type { RefillRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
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
});
