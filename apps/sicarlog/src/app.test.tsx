import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { render, waitFor } from "@testing-library/react";
import { syncTables, type VehicleRecord } from "./db.ts";
import { t } from "./i18n/index.ts";
import { SicarlogApp } from "./app.tsx";

const originalFetch = globalThis.fetch;

async function clearAllTables() {
  await Promise.all(syncTables.map((table) => table.clear()));
}

beforeEach(async () => {
  await clearAllTables();
});

afterEach(async () => {
  globalThis.fetch = originalFetch;
  await clearAllTables();
});

describe("SicarlogApp", () => {
  test("waits for initial sync before showing empty state and never redirects", async () => {
    let resolveSyncResponse!: (res: Response) => void;
    const syncResponsePromise = new Promise<Response>((resolve) => {
      resolveSyncResponse = resolve;
    });
    let syncStarted = false;

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/me")) {
        return new Response(JSON.stringify({ user: "alice" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.endsWith("/api/sync")) {
        syncStarted = true;
        return syncResponsePromise;
      }
      return new Response(null, { status: 404 });
    }) as unknown as typeof fetch;

    const { queryByText, getByText, getByRole } = render(<SicarlogApp />);

    await waitFor(() => {
      expect(syncStarted).toBe(true);
    });

    expect(window.location.hash).toBe("");
    expect(queryByText(t("noVehiclesTitle"))).toBeNull();

    resolveSyncResponse(
      new Response(JSON.stringify({ tables: {} }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    await waitFor(() => {
      expect(getByText(t("noVehiclesTitle"))).toBeDefined();
    });

    expect(getByText(t("noVehiclesBody"))).toBeDefined();
    expect(
      getByRole("link", { name: t("addVehicleAction") }).getAttribute("href")
    ).toBe("#/vehicles/new");
    expect(window.location.hash).toBe("");
  });

  test("renders synced vehicle without redirecting or flashing empty state", async () => {
    const remoteVehicle: VehicleRecord = {
      id: "v1",
      user_id: "alice",
      name: "Corolla",
      consumption_unit: "L/100km",
      updated_at: 1000,
      deleted: 0,
    };

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/me")) {
        return new Response(JSON.stringify({ user: "alice" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.endsWith("/api/sync")) {
        return new Response(
          JSON.stringify({
            tables: {
              vehicles: [remoteVehicle],
              vehicle_members: [],
              refills: [],
              expenses: [],
              webhooks: [],
              reminders: [],
            },
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
      return new Response(null, { status: 404 });
    }) as unknown as typeof fetch;

    const { getByText, queryByText } = render(<SicarlogApp />);

    await waitFor(() => {
      expect(getByText("Corolla")).toBeDefined();
    });

    expect(queryByText(t("noVehiclesTitle"))).toBeNull();
    expect(window.location.hash).toBe("");
  });
});
