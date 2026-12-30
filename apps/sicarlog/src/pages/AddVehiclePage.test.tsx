import { describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { COLOR_PALETTE } from "@siloggers/core/ui";
import { commonT } from "@siloggers/core/i18n";
import type { SaveVehicleInput, VehicleRecord } from "../db.ts";
import { AddVehiclePage } from "./AddVehiclePage.tsx";

describe("AddVehiclePage", () => {
  test("creates a vehicle with selected consumption unit and color", async () => {
    const saved: Array<{ input: SaveVehicleInput; id?: string }> = [];
    const { container, getByLabelText, getByRole } = render(
      <AddVehiclePage
        onSaveVehicle={async (input, id) => {
          saved.push({ input, id });
        }}
      />
    );

    expect(
      getByRole("link", { name: commonT("cancel") }).getAttribute("href")
    ).toBe("#/");

    const nameInput = container.querySelector('input[name="name"]') as HTMLInputElement;
    const unitSelect = container.querySelector('select[name="consumptionUnit"]') as HTMLSelectElement;

    fireEvent.change(nameInput, { target: { value: "  Corolla  " } });
    fireEvent.change(unitSelect, { target: { value: "km/L" } });
    fireEvent.click(getByLabelText(commonT(COLOR_PALETTE[0]!.labelKey)));
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(saved).toHaveLength(1);
    });
    expect(saved[0]).toEqual({
      input: {
        name: "Corolla",
        color: COLOR_PALETTE[0]!.value,
        consumption_unit: "km/L",
      },
      id: undefined,
    });
  });

  test("edits an existing vehicle without changing consumption_unit", async () => {
    const saved: Array<{ input: SaveVehicleInput; id?: string }> = [];
    const initial: VehicleRecord = {
      id: "v1",
      name: "Old Name",
      consumption_unit: "MPG",
      color: "#0d6efd",
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    };

    const { container, getByRole } = render(
      <AddVehiclePage
        initialVehicle={initial}
        onSaveVehicle={async (input, id) => {
          saved.push({ input, id });
        }}
      />
    );

    expect(
      getByRole("link", { name: commonT("cancel") }).getAttribute("href")
    ).toBe("#/vehicles");

    expect(container.querySelector('select[name="consumptionUnit"]')).toBeNull();
    const nameInput = container.querySelector('input[name="name"]') as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "New Name" } });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(saved).toHaveLength(1);
    });
    expect(saved[0]).toEqual({
      input: { name: "New Name", color: "#0d6efd" },
      id: "v1",
    });
  });
});
