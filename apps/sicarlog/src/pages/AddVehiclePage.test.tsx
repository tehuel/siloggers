import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { COLOR_PALETTE } from "@siloggers/core/ui";
import { commonT } from "@siloggers/core/i18n";
import { localDb, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { AddVehiclePage } from "./AddVehiclePage.tsx";

afterEach(async () => {
  await localDb.vehicles.clear();
});

describe("AddVehiclePage", () => {
  test("creates a vehicle with selected consumption unit and color", async () => {
    const selected: string[] = [];
    const toasts: string[] = [];
    const { container, getByLabelText, getByRole } = render(
      <AddVehiclePage
        onSelectVehicle={(id) => selected.push(id)}
        onToast={(m) => toasts.push(m)}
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

    await waitFor(async () => {
      const vehicles = await localDb.vehicles.toArray();
      expect(vehicles).toHaveLength(1);
      expect(vehicles[0]).toMatchObject({
        name: "Corolla",
        color: COLOR_PALETTE[0]!.value,
        consumption_unit: "km/L",
      });
      expect(selected).toEqual([vehicles[0]!.id]);
    });
    expect(toasts).toEqual([t("vehicleSavedToast")]);
    expect(window.location.hash).toBe("#/");
  });

  test("edits an existing vehicle without changing consumption_unit", async () => {
    const selected: string[] = [];
    const toasts: string[] = [];
    const initial: VehicleRecord = {
      id: "v1",
      name: "Old Name",
      consumption_unit: "MPG",
      color: "#0d6efd",
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    };
    await localDb.vehicles.put(initial);

    const { container, getByRole } = render(
      <AddVehiclePage
        initialVehicle={initial}
        onSelectVehicle={(id) => selected.push(id)}
        onToast={(m) => toasts.push(m)}
      />
    );

    expect(
      getByRole("link", { name: commonT("cancel") }).getAttribute("href")
    ).toBe("#/vehicles");

    expect(container.querySelector('select[name="consumptionUnit"]')).toBeNull();
    const nameInput = container.querySelector('input[name="name"]') as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "New Name" } });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const updated = await localDb.vehicles.get("v1");
      expect(updated).toMatchObject({
        name: "New Name",
        consumption_unit: "MPG",
        color: "#0d6efd",
        synced: 0,
      });
    });
    expect(selected).toEqual(["v1"]);
    expect(toasts).toEqual([t("vehicleSavedToast")]);
    expect(window.location.hash).toBe("#/vehicles");
  });
});
