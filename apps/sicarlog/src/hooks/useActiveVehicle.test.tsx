import { describe, expect, test } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import type { VehicleRecord } from "../db.ts";
import { useActiveVehicle } from "./useActiveVehicle.ts";

function makeVehicle(id: string, name: string): VehicleRecord {
  return {
    id,
    name,
    consumption_unit: "L/100km",
    updated_at: 1000,
    deleted: 0,
    synced: 0,
  };
}

describe("useActiveVehicle", () => {
  test("falls back to first vehicle and persists selection in localStorage", () => {
    const vehicles = [makeVehicle("v1", "Corolla"), makeVehicle("v2", "Civic")];
    const { result } = renderHook(() => useActiveVehicle(vehicles));

    expect(result.current.activeVehicleId).toBe("v1");
    expect(result.current.activeVehicle?.name).toBe("Corolla");

    act(() => result.current.selectVehicle("v2"));
    expect(result.current.activeVehicleId).toBe("v2");
    expect(result.current.activeVehicle?.name).toBe("Civic");
    expect(localStorage.getItem("sicarlog_active_vehicle")).toBe("v2");
  });

  test("falls back to first available vehicle when persisted vehicle was removed", () => {
    localStorage.setItem("sicarlog_active_vehicle", "deleted-id");
    const vehicles = [makeVehicle("v1", "Corolla")];
    const { result, rerender } = renderHook(
      ({ list }: { list: VehicleRecord[] }) => useActiveVehicle(list),
      { initialProps: { list: vehicles } }
    );

    expect(result.current.activeVehicleId).toBe("v1");

    rerender({ list: [] });
    expect(result.current.activeVehicleId).toBe("");
    expect(result.current.activeVehicle).toBeUndefined();
  });
});
