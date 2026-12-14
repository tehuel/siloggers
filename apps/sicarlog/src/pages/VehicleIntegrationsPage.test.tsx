import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { commonT } from "@siloggers/core/i18n";
import { localDb, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { VehicleIntegrationsPage } from "./VehicleIntegrationsPage.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  user_id: "alice",
  consumption_unit: "L/100km",
  color: "#0d6efd",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

afterEach(async () => {
  await localDb.vehicle_members.clear();
  await localDb.webhooks.clear();
});

describe("VehicleIntegrationsPage", () => {
  test("renders not-found state when vehicle is missing", () => {
    const { getByText } = render(
      <VehicleIntegrationsPage vehicle={undefined} onToast={() => {}} />
    );
    expect(getByText(t("vehicleNotFound"))).toBeDefined();
  });

  test("manages vehicle members and webhooks backed by localDb", async () => {
    await localDb.webhooks.bulkPut([
      {
        id: "wh-1",
        vehicle_id: "v1",
        label: "Fuel Hook",
        token: "tok-1",
        target: "refill",
        defaults_json: JSON.stringify({ fuel_type: "premium", station: "YPF" }),
        created_at: "2026-03-01T00:00:00.000Z",
        updated_at: 1000,
        deleted: 0,
        synced: 1,
      },
      {
        id: "wh-2",
        vehicle_id: "v1",
        label: "Toll Hook",
        token: "tok-2",
        target: "expense",
        defaults_json: JSON.stringify({
          category: "tolls",
          amount: 1200,
          description: "AU",
        }),
        created_at: "2026-03-02T00:00:00.000Z",
        updated_at: 1000,
        deleted: 0,
        synced: 1,
      },
    ]);

    const toasts: string[] = [];
    const { getByText, getByPlaceholderText, getAllByLabelText } = render(
      <VehicleIntegrationsPage vehicle={vehicle} onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect(getByText("Fuel Hook")).toBeDefined();
      expect(getByText("Toll Hook")).toBeDefined();
    });

    // Add a collaborator
    const memberInput = getByPlaceholderText(commonT("memberPlaceholder"));
    fireEvent.change(memberInput, { target: { value: "bob" } });
    fireEvent.submit(memberInput.closest("form")!);

    await waitFor(() => {
      expect(getByText("bob")).toBeDefined();
    });

    // Delete first webhook via confirmation modal
    fireEvent.click(getAllByLabelText(t("deleteWebhook"))[0]!);
    fireEvent.click(getByText(commonT("deleteAction")));

    await waitFor(async () => {
      const activeHooks = await localDb.webhooks
        .filter((w) => w.deleted === 0)
        .toArray();
      expect(activeHooks).toHaveLength(1);
    });
    expect(toasts).toContain(t("webhookDeletedToast"));
  });
});
