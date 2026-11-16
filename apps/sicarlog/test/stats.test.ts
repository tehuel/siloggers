import { describe, expect, test } from "bun:test";
import {
  calcConsumption,
  calcRefillMetrics,
  calcVehicleStats,
} from "../src/stats.ts";

describe("sicarlog stats & consumption helpers", () => {
  test("calcConsumption computes unit-independent volume per 100 distance", () => {
    expect(calcConsumption(40, 500)).toBe(8);
    expect(calcConsumption(0, 500)).toBeNull();
    expect(calcConsumption(40, 0)).toBeNull();
  });

  test("calcRefillMetrics derives unit price, distance delta, consumption, and cost per distance", () => {
    const first = calcRefillMetrics({
      odometer: 10000,
      volume: 40,
      total_cost: 60000,
    });
    expect(first.pricePerUnit).toBe(1500);
    expect(first.distanceDelta).toBeNull();
    expect(first.volumePer100Distance).toBeNull();
    expect(first.pricePerDistance).toBeNull();

    const second = calcRefillMetrics(
      { odometer: 10500, volume: 40, total_cost: 60000 },
      { odometer: 10000 }
    );
    expect(second.pricePerUnit).toBe(1500);
    expect(second.distanceDelta).toBe(500);
    expect(second.volumePer100Distance).toBe(8);
    expect(second.pricePerDistance).toBe(120);
  });

  test("calcVehicleStats aggregates totals and excludes first refill volume from average consumption", () => {
    const stats = calcVehicleStats(
      [
        { odometer: 11000, volume: 45, total_cost: 67500 },
        { odometer: 10500, volume: 35, total_cost: 52500 },
        { odometer: 10000, volume: 40, total_cost: 60000 },
      ],
      [{ amount: 25000 }, { amount: 15000 }]
    );

    expect(stats.fuelCost).toBe(180000);
    expect(stats.totalVolume).toBe(120);
    expect(stats.expenseCost).toBe(40000);
    expect(stats.totalDistance).toBe(1000);
    expect(stats.avgConsumption).toBe(8);
  });
});
