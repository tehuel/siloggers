import type { ExpenseRecord, RefillRecord } from "./db.ts";
import type { ConsumptionUnit } from "./types.ts";

/**
 * Calculates fuel consumption according to the vehicle's configured `consumptionUnit`:
 * - `"L/100km"`: `(volume / distance) * 100`
 * - `"km/L"` or `"MPG"`: `distance / volume`
 */
export function calcConsumption(
  volume: number,
  distance: number,
  consumptionUnit: ConsumptionUnit = "L/100km"
): number | null {
  if (distance <= 0 || volume <= 0) return null;
  switch (consumptionUnit) {
    case "L/100km":
      return (volume / distance) * 100;
    case "km/L":
    case "MPG":
      return distance / volume;
  }
}

export interface RefillMetrics {
  pricePerUnit: number | null;
  distanceDelta: number | null;
  consumption: number | null;
  pricePerDistance: number | null;
}

export function calcRefillMetrics(
  log: Pick<RefillRecord, "odometer" | "volume" | "total_cost">,
  previousLog?: Pick<RefillRecord, "odometer">,
  consumptionUnit: ConsumptionUnit = "L/100km"
): RefillMetrics {
  const pricePerUnit = log.volume > 0 ? log.total_cost / log.volume : null;
  const distanceDelta =
    previousLog && log.odometer > previousLog.odometer
      ? log.odometer - previousLog.odometer
      : null;
  const consumption =
    distanceDelta !== null
      ? calcConsumption(log.volume, distanceDelta, consumptionUnit)
      : null;
  const pricePerDistance =
    distanceDelta !== null && distanceDelta > 0
      ? log.total_cost / distanceDelta
      : null;

  return {
    pricePerUnit,
    distanceDelta,
    consumption,
    pricePerDistance,
  };
}

export interface VehicleStats {
  fuelCost: number;
  totalVolume: number;
  expenseCost: number;
  totalDistance: number;
  avgConsumption: number | null;
}

/**
 * Aggregates fuel and expense totals across a vehicle's history.
 * Expects `fuelLogs` ordered by `odometer` descending (most recent first).
 */
export function calcVehicleStats(
  fuelLogs: readonly Pick<RefillRecord, "odometer" | "volume" | "total_cost">[],
  expenses: readonly Pick<ExpenseRecord, "amount">[],
  consumptionUnit: ConsumptionUnit = "L/100km"
): VehicleStats {
  const fuelCost = fuelLogs.reduce((sum, l) => sum + l.total_cost, 0);
  const totalVolume = fuelLogs.reduce((sum, l) => sum + l.volume, 0);
  const expenseCost = expenses.reduce((sum, e) => sum + e.amount, 0);

  if (fuelLogs.length < 2) {
    return {
      fuelCost,
      totalVolume,
      expenseCost,
      totalDistance: 0,
      avgConsumption: null,
    };
  }

  const latest = fuelLogs[0]!;
  const oldest = fuelLogs[fuelLogs.length - 1]!;
  const totalDistance = Math.max(0, latest.odometer - oldest.odometer);
  const volumeUsed = fuelLogs
    .slice(0, -1)
    .reduce((sum, log) => sum + log.volume, 0);

  return {
    fuelCost,
    totalVolume,
    expenseCost,
    totalDistance,
    avgConsumption: calcConsumption(volumeUsed, totalDistance, consumptionUnit),
  };
}
