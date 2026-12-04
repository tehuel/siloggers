import { describe, expect, test } from "bun:test";
import {
  calcConsumption,
  calcRefillMetrics,
  calcVehicleStats,
} from "../src/stats.ts";

describe("sicarlog stats & consumption helpers", () => {
  test("calcConsumption uses the formula configured for the vehicle consumption_unit", () => {
    expect(calcConsumption(40, 500, "L/100km")).toBe(8);
    expect(calcConsumption(40, 500, "km/L")).toBe(12.5);
    expect(calcConsumption(10, 300, "MPG")).toBe(30);
    expect(calcConsumption(0, 500, "L/100km")).toBeNull();
    expect(calcConsumption(40, 0, "km/L")).toBeNull();
  });

  test("calcRefillMetrics requires full_tank on both current and previous refill to compute consumption", () => {
    const first = calcRefillMetrics({
      odometer: 10000,
      volume: 40,
      total_cost: 60000,
      full_tank: 1,
    });
    expect(first.pricePerUnit).toBe(1500);
    expect(first.distanceDelta).toBeNull();
    expect(first.consumption).toBeNull();
    expect(first.pricePerDistance).toBeNull();

    const bothFull = calcRefillMetrics(
      { odometer: 10500, volume: 40, total_cost: 60000, full_tank: 1 },
      { odometer: 10000, full_tank: 1 },
      "L/100km"
    );
    expect(bothFull.pricePerUnit).toBe(1500);
    expect(bothFull.distanceDelta).toBe(500);
    expect(bothFull.consumption).toBe(8);
    expect(bothFull.pricePerDistance).toBe(120);

    const currentPartial = calcRefillMetrics(
      { odometer: 10500, volume: 20, total_cost: 30000, full_tank: 0 },
      { odometer: 10000, full_tank: 1 },
      "L/100km"
    );
    expect(currentPartial.distanceDelta).toBe(500);
    expect(currentPartial.consumption).toBeNull();
    expect(currentPartial.pricePerDistance).toBeNull();

    const previousPartial = calcRefillMetrics(
      { odometer: 11000, volume: 40, total_cost: 60000, full_tank: 1 },
      { odometer: 10500, full_tank: 0 },
      "L/100km"
    );
    expect(previousPartial.distanceDelta).toBe(500);
    expect(previousPartial.consumption).toBeNull();
    expect(previousPartial.pricePerDistance).toBeNull();

    const missedPrev = calcRefillMetrics(
      { odometer: 11500, volume: 40, total_cost: 60000, full_tank: 1, missed: 1 },
      { odometer: 10500, full_tank: 1 },
      "L/100km"
    );
    expect(missedPrev.distanceDelta).toBe(1000);
    expect(missedPrev.consumption).toBeNull();
    expect(missedPrev.pricePerDistance).toBeNull();
  });

  test("calcVehicleStats aggregates totals and computes average consumption only across consecutive full-tank intervals", () => {
    const allFullLogs = [
      { odometer: 11000, volume: 45, total_cost: 67500, full_tank: 1 },
      { odometer: 10500, volume: 35, total_cost: 52500, full_tank: 1 },
      { odometer: 10000, volume: 40, total_cost: 60000, full_tank: 1 },
    ];
    const expenses = [{ amount: 25000 }, { amount: 15000 }];

    const statsPer100 = calcVehicleStats(allFullLogs, expenses, "L/100km");
    expect(statsPer100.fuelCost).toBe(180000);
    expect(statsPer100.totalVolume).toBe(120);
    expect(statsPer100.expenseCost).toBe(40000);
    expect(statsPer100.totalDistance).toBe(1000);
    expect(statsPer100.avgConsumption).toBe(8);

    const statsKmPerL = calcVehicleStats(allFullLogs, expenses, "km/L");
    expect(statsKmPerL.avgConsumption).toBe(12.5);

    const withPartialMiddle = [
      { odometer: 11000, volume: 45, total_cost: 67500, full_tank: 1 },
      { odometer: 10500, volume: 15, total_cost: 22500, full_tank: 0 },
      { odometer: 10000, volume: 40, total_cost: 60000, full_tank: 1 },
    ];
    const partialStats = calcVehicleStats(
      withPartialMiddle,
      expenses,
      "L/100km"
    );
    expect(partialStats.totalDistance).toBe(1000);
    expect(partialStats.avgConsumption).toBeNull();

    // Missed interval is skipped, but the following full-to-full interval still counts
    const withMissedMiddle = [
      { odometer: 12000, volume: 40, total_cost: 60000, full_tank: 1, missed: 0 },
      { odometer: 11500, volume: 35, total_cost: 52500, full_tank: 1, missed: 1 },
      { odometer: 10000, volume: 40, total_cost: 60000, full_tank: 1, missed: 0 },
    ];
    const missedStats = calcVehicleStats(
      withMissedMiddle,
      expenses,
      "L/100km"
    );
    expect(missedStats.totalDistance).toBe(2000);
    expect(missedStats.avgConsumption).toBe(8);
  });
});
