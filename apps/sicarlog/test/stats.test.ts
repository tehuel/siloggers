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

  test("calcRefillMetrics derives unit price, distance delta, consumption, and cost per distance", () => {
    const first = calcRefillMetrics({
      odometer: 10000,
      volume: 40,
      total_cost: 60000,
    });
    expect(first.pricePerUnit).toBe(1500);
    expect(first.distanceDelta).toBeNull();
    expect(first.consumption).toBeNull();
    expect(first.pricePerDistance).toBeNull();

    const secondPer100 = calcRefillMetrics(
      { odometer: 10500, volume: 40, total_cost: 60000 },
      { odometer: 10000 },
      "L/100km"
    );
    expect(secondPer100.pricePerUnit).toBe(1500);
    expect(secondPer100.distanceDelta).toBe(500);
    expect(secondPer100.consumption).toBe(8);
    expect(secondPer100.pricePerDistance).toBe(120);

    const secondKmPerL = calcRefillMetrics(
      { odometer: 10500, volume: 40, total_cost: 60000 },
      { odometer: 10000 },
      "km/L"
    );
    expect(secondKmPerL.consumption).toBe(12.5);
  });

  test("calcVehicleStats aggregates totals and computes average consumption in vehicle unit", () => {
    const logs = [
      { odometer: 11000, volume: 45, total_cost: 67500 },
      { odometer: 10500, volume: 35, total_cost: 52500 },
      { odometer: 10000, volume: 40, total_cost: 60000 },
    ];
    const expenses = [{ amount: 25000 }, { amount: 15000 }];

    const statsPer100 = calcVehicleStats(logs, expenses, "L/100km");
    expect(statsPer100.fuelCost).toBe(180000);
    expect(statsPer100.totalVolume).toBe(120);
    expect(statsPer100.expenseCost).toBe(40000);
    expect(statsPer100.totalDistance).toBe(1000);
    expect(statsPer100.avgConsumption).toBe(8);

    const statsKmPerL = calcVehicleStats(logs, expenses, "km/L");
    expect(statsKmPerL.avgConsumption).toBe(12.5);
  });
});
