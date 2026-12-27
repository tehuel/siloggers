import { describe, expect, test } from "bun:test";
import { fireEvent, render } from "@testing-library/react";
import type { RefillRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { FuelLogItem } from "./FuelLogItem.tsx";

const vehicle: VehicleRecord = {
  id: "v1",
  name: "Corolla",
  consumption_unit: "L/100km",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

function makeRefill(overrides: Partial<RefillRecord> = {}): RefillRecord {
  return {
    id: "ref-2",
    vehicle_id: "v1",
    date: "2026-03-10",
    odometer: 10500,
    volume: 40,
    total_cost: 60000,
    full_tank: 1,
    missed: 0,
    updated_at: 2000,
    deleted: 0,
    synced: 1,
    ...overrides,
  };
}

describe("FuelLogItem", () => {
  test("renders calculated metrics, geolocation map link, metadata, and triggers onRemove", () => {
    const removed: RefillRecord[] = [];
    const prev = makeRefill({ id: "ref-1", odometer: 10000 });
    const log = makeRefill({
      fuel_type: "premium",
      station: "YPF",
      missed: 1,
      notes: "Highway",
      latitude: -34.6,
      longitude: -58.38,
      synced: 0,
      user_id: "alice",
    });

    const { container, getByLabelText } = render(
      <table>
        <tbody>
          <FuelLogItem
            log={log}
            previousLog={prev}
            vehicle={vehicle}
            isShared={true}
            onRemove={(r) => removed.push(r)}
          />
        </tbody>
      </table>
    );

    const mapLink = getByLabelText(t("openLocationInMap"));
    expect(mapLink.getAttribute("href")).toBe(
      "https://www.google.com/maps?q=-34.6,-58.38"
    );
    expect(container.textContent).toContain("alice");
    expect(container.textContent).toContain("YPF");
    expect(container.textContent).toContain("Highway");
    expect(container.textContent).toContain(t("missedRefillBadge"));
    expect(container.textContent).toContain(t("localBadge"));
    expect(container.textContent).toContain("+500");

    fireEvent.click(getByLabelText(t("deleteAction")));
    expect(removed).toEqual([log]);
  });

  test("renders dashes when there is no previous refill or coordinates", () => {
    const { container, queryByLabelText } = render(
      <table>
        <tbody>
          <FuelLogItem
            log={makeRefill({ volume: 0 })}
            vehicle={vehicle}
            onRemove={() => {}}
          />
        </tbody>
      </table>
    );

    expect(queryByLabelText(t("openLocationInMap"))).toBeNull();
    expect(container.textContent).toContain("—");
  });
});
