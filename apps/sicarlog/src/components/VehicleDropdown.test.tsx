import { describe, expect, test } from "bun:test";
import { fireEvent, render } from "@testing-library/react";
import type { VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { VehicleDropdown } from "./VehicleDropdown.tsx";

function makeVehicle(id: string, name: string): VehicleRecord {
  return {
    id,
    name,
    consumption_unit: "L/100km",
    updated_at: 1000,
    deleted: 0,
    synced: 1,
  };
}

describe("VehicleDropdown", () => {
  test("returns null with zero vehicles and renders simple link with one vehicle", () => {
    const { container, rerender, getByText, queryByLabelText } = render(
      <VehicleDropdown vehicles={[]} onSelect={() => {}} />
    );
    expect(container.innerHTML).toBe("");

    const v1 = makeVehicle("v1", "Corolla");
    rerender(
      <VehicleDropdown vehicles={[v1]} activeVehicle={v1} onSelect={() => {}} />
    );
    expect(getByText("Corolla").closest("a")?.getAttribute("href")).toBe("#/vehicles");
    expect(queryByLabelText(t("switchVehicle"))).toBeNull();
  });

  test("opens dropdown with multiple vehicles, selects item, and closes on Escape", () => {
    const v1 = makeVehicle("v1", "Corolla");
    const v2 = makeVehicle("v2", "Civic");
    const selected: string[] = [];

    const { getByLabelText, getByText, queryByText } = render(
      <VehicleDropdown
        vehicles={[v1, v2]}
        activeVehicle={v1}
        onSelect={(id) => selected.push(id)}
      />
    );

    const toggle = getByLabelText(t("switchVehicle"));
    fireEvent.click(toggle);
    expect(getByText("Civic")).toBeDefined();
    expect(getByText("✓")).toBeDefined();

    fireEvent.click(getByText("Civic"));
    expect(selected).toEqual(["v2"]);
    expect(queryByText("Civic")).toBeNull();

    // Open again and close with Escape
    fireEvent.click(toggle);
    expect(getByText("Civic")).toBeDefined();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(queryByText("Civic")).toBeNull();
  });
});
