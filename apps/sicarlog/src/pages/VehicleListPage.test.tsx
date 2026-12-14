import { describe, expect, test } from "bun:test";
import { fireEvent, render } from "@testing-library/react";
import { commonT } from "@siloggers/core/i18n";
import type { VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { VehicleListPage } from "./VehicleListPage.tsx";

const vehicles: VehicleRecord[] = [
  {
    id: "v1",
    name: "Corolla",
    consumption_unit: "L/100km",
    updated_at: 1000,
    deleted: 0,
    synced: 1,
  },
  {
    id: "v2",
    name: "Civic",
    consumption_unit: "km/L",
    updated_at: 2000,
    deleted: 0,
    synced: 1,
  },
];

describe("VehicleListPage", () => {
  test("renders vehicles, count label, and forwards select/remove actions", () => {
    const selected: string[] = [];
    const removed: VehicleRecord[] = [];

    const { getByText, getAllByLabelText } = render(
      <VehicleListPage
        vehicles={vehicles}
        activeVehicleId="v1"
        sharedVehicleIds={new Set(["v2"])}
        onSelectVehicle={(id) => selected.push(id)}
        onRemoveVehicle={(v) => removed.push(v)}
      />
    );

    expect(getByText("Corolla")).toBeDefined();
    expect(getByText("Civic")).toBeDefined();
    expect(getByText(t("vehiclesCount", 2))).toBeDefined();

    fireEvent.click(getByText("Civic"));
    expect(selected).toEqual(["v2"]);

    fireEvent.click(getAllByLabelText(commonT("deleteAction"))[0]!);
    expect(removed).toEqual([vehicles[0]!]);
  });
});
