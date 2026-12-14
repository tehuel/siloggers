import { describe, expect, test } from "bun:test";
import { fireEvent, render } from "@testing-library/react";
import { commonT } from "@siloggers/core/i18n";
import type { VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { VehicleItem } from "./VehicleItem.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "km/L",
  color: "#0d6efd",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

describe("VehicleItem", () => {
  test("renders vehicle info, shared indicator, selects vehicle, and triggers remove", () => {
    const selected: string[] = [];
    const removed: VehicleRecord[] = [];

    const { getByText, getByTitle, getByLabelText } = render(
      <ul>
        <VehicleItem
          vehicle={vehicle}
          isActive={true}
          isShared={true}
          onSelect={(id) => selected.push(id)}
          onRemove={(v) => removed.push(v)}
        />
      </ul>
    );

    expect(getByText("Corolla")).toBeDefined();
    expect(getByText("km/L")).toBeDefined();
    expect(getByTitle(t("sharedBadge"))).toBeDefined();

    fireEvent.click(getByText("Corolla"));
    expect(selected).toEqual(["v1"]);

    fireEvent.click(getByLabelText(commonT("deleteAction")));
    expect(removed).toEqual([vehicle]);
  });
});
