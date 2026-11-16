import { useCallback, useState } from "react";
import type { VehicleRecord } from "../db.ts";

const ACTIVE_VEHICLE_KEY = "sicarlog_active_vehicle";

/**
 * Persists the active vehicle ID in `localStorage` and falls back to the first
 * available vehicle when none is selected or the selected vehicle was removed.
 */
export function useActiveVehicle(vehicles: readonly VehicleRecord[] = []) {
  const [selectedId, setSelectedId] = useState<string>(
    () => localStorage.getItem(ACTIVE_VEHICLE_KEY) || ""
  );

  const selectVehicle = useCallback((id: string) => {
    setSelectedId(id);
    localStorage.setItem(ACTIVE_VEHICLE_KEY, id);
  }, []);

  const activeVehicle =
    vehicles.find((v) => v.id === selectedId) ?? vehicles[0];

  return {
    activeVehicleId: activeVehicle?.id ?? "",
    activeVehicle,
    selectVehicle,
  };
}
