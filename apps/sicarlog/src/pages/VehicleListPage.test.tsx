import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor, within } from "@testing-library/react";
import { commonT } from "@siloggers/core/i18n";
import { localDb, syncTables, type VehicleRecord } from "../db.ts";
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

afterEach(async () => {
  await Promise.all(syncTables.map((table) => table.clear()));
});

describe("VehicleListPage", () => {
  test("renders vehicles, shared badge, count label, selects, and soft-deletes after confirmation", async () => {
    await localDb.vehicles.bulkPut(vehicles);
    await localDb.vehicle_members.put({
      id: "m1",
      vehicle_id: "v2",
      member_id: "bob",
      created_at: "2026-03-01T00:00:00.000Z",
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    });
    const selected: string[] = [];
    const toasts: string[] = [];

    const { getByText, getByTitle, getAllByLabelText, getByRole } = render(
      <VehicleListPage
        vehicles={vehicles}
        activeVehicleId="v1"
        onSelectVehicle={(id) => selected.push(id)}
        onToast={(m) => toasts.push(m)}
      />
    );

    expect(getByText("Corolla")).toBeDefined();
    expect(getByText("Civic")).toBeDefined();
    expect(getByText(t("vehiclesCount", 2))).toBeDefined();
    await waitFor(() => {
      expect(getByTitle(commonT("sharedBadge"))).toBeDefined();
    });

    fireEvent.click(getByText("Civic"));
    expect(selected).toEqual(["v2"]);

    fireEvent.click(getAllByLabelText(commonT("deleteAction"))[0]!);
    fireEvent.click(
      within(getByRole("dialog")).getByRole("button", {
        name: commonT("deleteAction"),
      })
    );

    await waitFor(async () => {
      const deleted = await localDb.vehicles.get("v1");
      expect(deleted?.deleted).toBe(1);
    });
    expect(toasts).toEqual([t("vehicleDeletedToast")]);
  });

  test("renders empty state with add vehicle link when there are no vehicles", () => {
    const { getByText, getByRole, queryByText } = render(
      <VehicleListPage
        vehicles={[]}
        activeVehicleId=""
        onSelectVehicle={() => {}}
        onToast={() => {}}
      />
    );

    expect(getByText(t("noVehiclesTitle"))).toBeDefined();
    expect(getByText(t("noVehiclesBody"))).toBeDefined();
    expect(
      getByRole("link", { name: t("addVehicleAction") }).getAttribute("href")
    ).toBe("#/vehicles/new");
    expect(queryByText(t("vehiclesCount", 0))).toBeNull();
  });
});
