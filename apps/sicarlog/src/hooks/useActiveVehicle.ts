import { useCallback, useEffect, useMemo, useState } from "react";
import type { VehicleRecord } from "../db.ts";

const ACTIVE_VEHICLE_KEY = "sicarlog_active_vehicle";

/**
 * Persists the active vehicle ID in `localStorage` and falls back to the first
 * available vehicle when none is selected or the selected vehicle was removed.
 */
export function useActiveVehicle(vehicles: readonly VehicleRecord[]) {
  const [activeVehicleId, setActiveVehicleIdState] = useState<string>(
    () => localStorage.getItem(ACTIVE_VEHICLE_KEY) || ""
  );

  const selectVehicle = useCallback((id: string) => {
    setActiveVehicleIdState(id);
    if (id) {
      localStorage.setItem(ACTIVE_VEHICLE_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_VEHICLE_KEY);
    }
  }, []);

  useEffect(() => {
    if (
      vehicles.length > 0 &&
      !vehicles.some((v) => v.id === activeVehicleId)
    ) {
      selectVehicle(vehicles[0]!.id);
    } else if (vehicles.length === 0 && activeVehicleId !== "") {
      selectVehicle("");
    }
  }, [vehicles, activeVehicleId, selectVehicle]);

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.id === activeVehicleId),
    [vehicles, activeVehicleId]
  );

  return {
    activeVehicleId,
    activeVehicle,
    selectVehicle,
  };
}
