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
  log: Pick<
    RefillRecord,
    "odometer" | "volume" | "total_cost" | "full_tank" | "missed"
  >,
  previousLog?: Pick<RefillRecord, "odometer" | "full_tank">,
  consumptionUnit: ConsumptionUnit = "L/100km"
): RefillMetrics {
  const pricePerUnit = log.volume > 0 ? log.total_cost / log.volume : null;
  const distanceDelta =
    previousLog && log.odometer > previousLog.odometer
      ? log.odometer - previousLog.odometer
      : null;
  const canCalcConsumption =
    distanceDelta !== null &&
    Boolean(log.full_tank) &&
    !Boolean(log.missed) &&
    Boolean(previousLog?.full_tank);
  const consumption = canCalcConsumption
    ? calcConsumption(log.volume, distanceDelta, consumptionUnit)
    : null;
  const pricePerDistance = canCalcConsumption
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
 * Only consecutive full-tank intervals (`log.full_tank && !log.missed && prev.full_tank`)
 * are included in `avgConsumption`.
 */
export function calcVehicleStats(
  fuelLogs: readonly Pick<
    RefillRecord,
    "odometer" | "volume" | "total_cost" | "full_tank" | "missed"
  >[],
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

  let validDistance = 0;
  let validVolume = 0;
  for (let i = 0; i < fuelLogs.length - 1; i++) {
    const current = fuelLogs[i]!;
    const prev = fuelLogs[i + 1]!;
    if (
      Boolean(current.full_tank) &&
      !Boolean(current.missed) &&
      Boolean(prev.full_tank) &&
      current.odometer > prev.odometer
    ) {
      validDistance += current.odometer - prev.odometer;
      validVolume += current.volume;
    }
  }

  return {
    fuelCost,
    totalVolume,
    expenseCost,
    totalDistance,
    avgConsumption: calcConsumption(
      validVolume,
      validDistance,
      consumptionUnit
    ),
  };
}
