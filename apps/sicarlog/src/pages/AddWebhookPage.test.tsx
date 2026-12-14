import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { localDb, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { AddWebhookPage } from "./AddWebhookPage.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "L/100km",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

afterEach(async () => {
  await localDb.webhooks.clear();
});

describe("AddWebhookPage", () => {
  test("creates a refill webhook in localDb, shows toast, and redirects", async () => {
    const toasts: string[] = [];
    const { container, getByLabelText } = render(
      <AddWebhookPage vehicle={vehicle} onToast={(m) => toasts.push(m)} />
    );

    fireEvent.change(container.querySelector("#sicarlog-wh-label")!, {
      target: { value: "Shortcuts Fuel" },
    });
    fireEvent.change(getByLabelText(t("fuelTypeLabel")), {
      target: { value: "premium" },
    });
    fireEvent.change(getByLabelText(t("stationLabel")), {
      target: { value: "YPF" },
    });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const hooks = await localDb.webhooks.toArray();
      expect(hooks).toHaveLength(1);
      expect(hooks[0]?.target).toBe("refill");
      expect(hooks[0]?.label).toBe("Shortcuts Fuel");
      expect(JSON.parse(hooks[0]!.defaults_json!)).toEqual({
        fuel_type: "premium",
        station: "YPF",
        full_tank: true,
      });
    });

    expect(toasts).toEqual([t("webhookCreatedToast")]);
    expect(window.location.hash).toBe("#/vehicles/v1/integrations");
  });

  test("switches target to expense and saves expense defaults", async () => {
    const toasts: string[] = [];
    const { container, getByText, getByLabelText } = render(
      <AddWebhookPage vehicle={vehicle} onToast={(m) => toasts.push(m)} />
    );

    fireEvent.change(container.querySelector("#sicarlog-wh-label")!, {
      target: { value: "Toll shortcut" },
    });
    fireEvent.click(getByText(t("expensesHeading")));
    fireEvent.change(getByLabelText(t("categoryLabel")), {
      target: { value: "tolls" },
    });
    fireEvent.change(getByLabelText(t("amountLabel")), {
      target: { value: "1500" },
    });
    fireEvent.change(getByLabelText(t("descriptionCol")), {
      target: { value: "Autopista" },
    });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const hooks = await localDb.webhooks.toArray();
      expect(hooks).toHaveLength(1);
      expect(hooks[0]?.target).toBe("expense");
      expect(JSON.parse(hooks[0]!.defaults_json!)).toEqual({
        category: "tolls",
        amount: 1500,
        description: "Autopista",
      });
    });
    expect(toasts).toEqual([t("webhookCreatedToast")]);
  });
});
