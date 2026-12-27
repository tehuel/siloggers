import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { localDb, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { ImportDataPage } from "./ImportDataPage.tsx";

const vehicles: VehicleRecord[] = [
  {
    id: "v1",
    name: "Corolla",
    consumption_unit: "L/100km",
    updated_at: 1000,
    deleted: 0,
    synced: 1,
  },
];

afterEach(async () => {
  await localDb.vehicles.clear();
  await localDb.refills.clear();
  await localDb.expenses.clear();
});

describe("ImportDataPage", () => {
  test("renders empty state when user has no vehicles", () => {
    const { getByText } = render(
      <ImportDataPage
        vehicles={[]}
        activeVehicleId={null}
        onSelectVehicle={() => {}}
        onToast={() => {}}
      />
    );
    expect(getByText(t("importNoVehiclesTitle"))).toBeDefined();
  });

  test("imports refills CSV into localDb, reports summary, and deduplicates on re-import", async () => {
    await localDb.vehicles.put(vehicles[0]!);
    const toasts: string[] = [];
    const selected: string[] = [];

    const { container, getByText } = render(
      <ImportDataPage
        vehicles={vehicles}
        activeVehicleId="v1"
        onSelectVehicle={(id) => selected.push(id)}
        onToast={(m) => toasts.push(m)}
      />
    );

    const fileInput = container.querySelector("#import-file") as HTMLInputElement;
    const csv = [
      "date,odometer,volume,total_cost",
      "2026-03-01,10000,40,60000",
      "2026-03-10,10500,38,57000",
    ].join("\n");
    const file = new File([csv], "refills.csv", { type: "text/csv" });

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(getByText(t("importSummaryRefillsReady", 2))).toBeDefined();
    });

    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      expect(await localDb.refills.count()).toBe(2);
    });
    expect(selected).toEqual(["v1"]);
    expect(toasts[0]).toBe(t("importRefillsResultToast", 2, 0));
    expect(window.location.hash).toBe("#/fuel");

    // Re-importing same CSV detects 2 duplicates
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => {
      expect(toasts).toHaveLength(2);
    });
    expect(toasts[1]).toBe(t("importRefillsResultToast", 0, 2));
  });

  test("shows header error for invalid CSV and imports valid expenses CSV", async () => {
    await localDb.vehicles.put(vehicles[0]!);
    const toasts: string[] = [];
    const { container, getByText } = render(
      <ImportDataPage
        vehicles={vehicles}
        activeVehicleId="v1"
        onSelectVehicle={() => {}}
        onToast={(m) => toasts.push(m)}
      />
    );

    const typeSelect = container.querySelector("#import-type") as HTMLSelectElement;
    const fileInput = container.querySelector("#import-file") as HTMLInputElement;

    fireEvent.change(typeSelect, { target: { value: "expenses" } });

    // Missing columns error
    const badFile = new File(["foo,bar\n1,2"], "bad.csv", { type: "text/csv" });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    await waitFor(() => {
      expect(container.querySelector(".text-danger")).not.toBeNull();
    });

    // Valid expenses CSV
    const goodCsv = [
      "date,category,amount,description",
      "2026-03-05,repair,25000,Brake pads",
    ].join("\n");
    const goodFile = new File([goodCsv], "expenses.csv", { type: "text/csv" });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });

    await waitFor(() => {
      expect(getByText(t("importSummaryExpensesReady", 1))).toBeDefined();
    });

    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      expect(await localDb.expenses.count()).toBe(1);
    });
    expect(toasts).toEqual([t("importExpensesResultToast", 1, 0)]);
    expect(window.location.hash).toBe("#/expenses");
  });
});
