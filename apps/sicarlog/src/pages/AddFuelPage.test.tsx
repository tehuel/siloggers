import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { localDb, type RefillRecord, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { AddFuelPage } from "./AddFuelPage.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "L/100km",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

const originalGeolocation = navigator.geolocation;

afterEach(async () => {
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: originalGeolocation,
  });
  await localDb.refills.clear();
});

describe("AddFuelPage", () => {
  test("auto-calculates third pricing field from the two most recently edited fields", () => {
    const { container } = render(
      <AddFuelPage vehicle={vehicle} onToast={() => {}} />
    );

    const volume = container.querySelector('input[name="volume"]') as HTMLInputElement;
    const price = container.querySelector('input[name="pricePerUnit"]') as HTMLInputElement;
    const total = container.querySelector('input[name="totalCost"]') as HTMLInputElement;

    // volume + price -> totalCost
    fireEvent.change(volume, { target: { value: "40" } });
    fireEvent.change(price, { target: { value: "1500" } });
    expect(total.value).toBe("60000.00");

    // price + totalCost -> volume
    fireEvent.change(total, { target: { value: "75000" } });
    expect(volume.value).toBe("50.00");

    // totalCost + volume -> pricePerUnit
    fireEvent.change(volume, { target: { value: "25" } });
    expect(price.value).toBe("3000.00");
  });

  test("handles geolocation success, error, clear, and submits full refill payload", async () => {
    const toasts: string[] = [];
    let shouldFail = false;

    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (
          ok: (pos: { coords: { latitude: number; longitude: number } }) => void,
          err: () => void
        ) => {
          if (shouldFail) err();
          else ok({ coords: { latitude: -34.603722, longitude: -58.381592 } });
        },
      },
    });

    const { container, getByText, getByLabelText } = render(
      <AddFuelPage vehicle={vehicle} onToast={(m) => toasts.push(m)} />
    );

    // Toggle optional details
    fireEvent.click(getByText(`+ ${t("detailsToggle")}`));

    // Geolocation error shows message
    shouldFail = true;
    fireEvent.click(getByText(t("useCurrentLocation")));
    expect(getByText(t("locationError"))).toBeDefined();

    // Geolocation success fills coordinates
    shouldFail = false;
    fireEvent.click(getByText(t("useCurrentLocation")));
    expect((getByLabelText(t("latitudeLabel")) as HTMLInputElement).value).toBe("-34.603722");
    expect((getByLabelText(t("longitudeLabel")) as HTMLInputElement).value).toBe("-58.381592");

    // Clear location resets inputs
    fireEvent.click(getByText(t("clearLocation")));
    expect((getByLabelText(t("latitudeLabel")) as HTMLInputElement).value).toBe("");

    // Fill required fields + valid location and submit
    fireEvent.change(container.querySelector('input[name="odometer"]')!, {
      target: { value: "45200" },
    });
    fireEvent.change(container.querySelector('input[name="volume"]')!, {
      target: { value: "40" },
    });
    fireEvent.change(container.querySelector('input[name="pricePerUnit"]')!, {
      target: { value: "1500" },
    });
    fireEvent.change(getByLabelText(t("latitudeLabel")), {
      target: { value: "-34.6" },
    });
    // Partial coordinates (missing longitude) should not submit
    fireEvent.submit(container.querySelector("form")!);
    expect(await localDb.refills.count()).toBe(0);

    fireEvent.change(getByLabelText(t("longitudeLabel")), {
      target: { value: "-58.38" },
    });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const refills = await localDb.refills.toArray();
      expect(refills).toHaveLength(1);
      expect(refills[0]).toMatchObject({
        vehicle_id: "v1",
        odometer: 45200,
        volume: 40,
        total_cost: 60000,
        full_tank: 1,
        missed: 0,
        latitude: -34.6,
        longitude: -58.38,
      });
    });
    expect(toasts).toEqual([t("refillSavedToast")]);
    expect(window.location.hash).toBe("#/fuel");
  });

  test("prefills fields in edit mode and updates the existing record", async () => {
    const toasts: string[] = [];
    const initialLog: RefillRecord = {
      id: "r1",
      vehicle_id: "v1",
      date: "2026-03-10T12:00:00.000Z",
      odometer: 50000,
      volume: 30,
      total_cost: 45000,
      full_tank: 0,
      missed: 1,
      station: "Shell",
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    };
    await localDb.refills.put(initialLog);

    const { container } = render(
      <AddFuelPage
        vehicle={vehicle}
        editId="r1"
        onToast={(m) => toasts.push(m)}
      />
    );

    await waitFor(() => {
      expect(container.querySelector("form")).not.toBeNull();
    });
    expect((container.querySelector('input[name="pricePerUnit"]') as HTMLInputElement).value).toBe(
      "1500.00"
    );
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const updated = await localDb.refills.get("r1");
      expect(updated?.full_tank).toBe(0);
      expect(updated?.missed).toBe(1);
      expect(updated?.station).toBe("Shell");
      expect(updated?.synced).toBe(0);
      expect(toasts).toEqual([t("refillSavedToast")]);
    });
    expect(window.location.hash).toBe("#/fuel");
  });
});
