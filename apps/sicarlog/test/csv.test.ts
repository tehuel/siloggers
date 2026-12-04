import { describe, expect, test } from "bun:test";
import {
  expenseDedupeKey,
  parseExpensesCsv,
  parseRefillsCsv,
  refillDedupeKey,
  sampleCsvForTarget,
} from "../src/csv.ts";

describe("parseRefillsCsv", () => {
  test("parses refills with volume + total_cost and optional fields", () => {
    const csv = [
      "date,odometer,volume,total_cost,full_tank,missed,fuel_type,station,latitude,longitude,notes",
      '2026-01-10T12:00:00Z,45200,40.5,60750,true,true,premium,YPF,-34.6037,-58.3816,"Ruta 2, km 100"',
      "2026-01-20T12:00:00Z,45700,35,52500,0,,regular,,,,",
    ].join("\n");

    const res = parseRefillsCsv(csv);
    expect(res.missingColumns).toEqual([]);
    expect(res.missingPricingColumns).toBe(false);
    expect(res.skipped).toBe(0);
    expect(res.entries).toEqual([
      {
        date: "2026-01-10T12:00:00.000Z",
        odometer: 45200,
        volume: 40.5,
        total_cost: 60750,
        full_tank: 1,
        missed: 1,
        fuel_type: "premium",
        station: "YPF",
        latitude: -34.6037,
        longitude: -58.3816,
        notes: "Ruta 2, km 100",
      },
      {
        date: "2026-01-20T12:00:00.000Z",
        odometer: 45700,
        volume: 35,
        total_cost: 52500,
        full_tank: 0,
        missed: 0,
        fuel_type: "regular",
        station: null,
        latitude: null,
        longitude: null,
        notes: null,
      },
    ]);
  });

  test("computes missing pricing field when 2 of 3 are provided and accepts all 3", () => {
    const csv = [
      "date,odometer,volume,unit_price,total_cost",
      "2026-01-10T12:00:00Z,10000,40,1500,", // computes total_cost = 60000
      "2026-01-11T12:00:00Z,10500,,1500,60000", // computes volume = 40
      "2026-01-12T12:00:00Z,11000,40,1500,60000", // all 3 present
      "2026-01-13T12:00:00Z,11500,40,,", // only 1 present -> skipped
    ].join("\n");

    const res = parseRefillsCsv(csv);
    expect(res.missingColumns).toEqual([]);
    expect(res.missingPricingColumns).toBe(false);
    expect(res.skipped).toBe(1);
    expect(res.entries).toEqual([
      {
        date: "2026-01-10T12:00:00.000Z",
        odometer: 10000,
        volume: 40,
        total_cost: 60000,
        full_tank: 1,
        missed: 0,
        fuel_type: null,
        station: null,
        latitude: null,
        longitude: null,
        notes: null,
      },
      {
        date: "2026-01-11T12:00:00.000Z",
        odometer: 10500,
        volume: 40,
        total_cost: 60000,
        full_tank: 1,
        missed: 0,
        fuel_type: null,
        station: null,
        latitude: null,
        longitude: null,
        notes: null,
      },
      {
        date: "2026-01-12T12:00:00.000Z",
        odometer: 11000,
        volume: 40,
        total_cost: 60000,
        full_tank: 1,
        missed: 0,
        fuel_type: null,
        station: null,
        latitude: null,
        longitude: null,
        notes: null,
      },
    ]);
  });

  test("flags missing required and pricing header columns", () => {
    const res = parseRefillsCsv("date,volume\n2026-01-10,40");
    expect(res.missingColumns).toEqual(["odometer"]);
    expect(res.missingPricingColumns).toBe(true);
    expect(res.entries).toEqual([]);
  });

  test("skips rows with invalid fuel_type, full_tank, missed, coordinates, date, or numbers", () => {
    const csv = [
      "date,odometer,volume,total_cost,full_tank,missed,fuel_type,latitude,longitude",
      "bad-date,10000,40,60000,1,0,regular,,",
      "2026-01-10T12:00:00Z,0,40,60000,1,0,regular,,",
      "2026-01-10T12:00:00Z,10000,40,60000,maybe,0,regular,,",
      "2026-01-10T12:00:00Z,10000,40,60000,1,maybe,regular,,",
      "2026-01-10T12:00:00Z,10000,40,60000,1,0,diesel,,",
      "2026-01-10T12:00:00Z,10000,40,60000,1,0,regular,-34.6,", // missing lng
      "2026-01-10T12:00:00Z,10000,40,60000,1,0,regular,95,-58.3", // out of range
      "2026-01-10 14:25,10000,40,60000,sí,no,REGULAR,-34.6,-58.3",
    ].join("\n");

    const res = parseRefillsCsv(csv);
    expect(res.entries).toHaveLength(1);
    expect(res.entries[0]!.fuel_type).toBe("regular");
    expect(res.entries[0]!.full_tank).toBe(1);
    expect(res.entries[0]!.missed).toBe(0);
    expect(res.entries[0]!.latitude).toBe(-34.6);
    expect(res.entries[0]!.longitude).toBe(-58.3);
    const parsedDate = new Date(res.entries[0]!.date);
    expect(parsedDate.getHours()).toBe(14);
    expect(parsedDate.getMinutes()).toBe(25);
    expect(res.skipped).toBe(7);
  });

  test("refillDedupeKey normalizes undefined and null identically", () => {
    expect(
      refillDedupeKey({
        date: "2026-01-10T12:00:00.000Z",
        odometer: 45000,
        volume: 40,
        total_cost: 60000,
        full_tank: 1,
        missed: 0,
        fuel_type: null,
        station: null,
        latitude: null,
        longitude: null,
        notes: null,
      })
    ).toBe(
      refillDedupeKey({
        date: "2026-01-10T12:00:00.000Z",
        odometer: 45000,
        volume: 40,
        total_cost: 60000,
        full_tank: 1,
      })
    );
  });
});

describe("parseExpensesCsv", () => {
  test("parses valid expenses with optional odometer", () => {
    const csv = [
      "date,category,amount,description,odometer",
      "2026-02-15,maintenance,85000,Cambio de aceite,46000",
      "2026-02-20,INSURANCE,42000,Seguro mensual,",
    ].join("\n");

    const res = parseExpensesCsv(csv);
    expect(res.missingColumns).toEqual([]);
    expect(res.skipped).toBe(0);
    expect(res.entries).toEqual([
      {
        date: "2026-02-15",
        category: "maintenance",
        amount: 85000,
        odometer: 46000,
        description: "Cambio de aceite",
      },
      {
        date: "2026-02-20",
        category: "insurance",
        amount: 42000,
        odometer: null,
        description: "Seguro mensual",
      },
    ]);
  });

  test("flags missing required columns", () => {
    const res = parseExpensesCsv("date,amount\n2026-02-15,100");
    expect(res.missingColumns).toEqual(["category", "description"]);
    expect(res.entries).toEqual([]);
  });

  test("skips rows with invalid category, amount, description, or odometer", () => {
    const csv = [
      "date,category,amount,description,odometer",
      "2026-02-15,unknown,100,Test,",
      "2026-02-15,repair,0,Test,",
      "2026-02-15,repair,100,   ,",
      "2026-02-15,repair,100,Test,-5",
      "2026-02-15,tolls,2500,Autopista,46100",
    ].join("\n");

    const res = parseExpensesCsv(csv);
    expect(res.entries).toHaveLength(1);
    expect(res.entries[0]!.category).toBe("tolls");
    expect(res.skipped).toBe(4);
  });

  test("expenseDedupeKey normalizes undefined and null identically", () => {
    expect(
      expenseDedupeKey({
        date: "2026-02-15",
        category: "maintenance",
        amount: 1000,
        odometer: null,
        description: "Aceite",
      })
    ).toBe(
      expenseDedupeKey({
        date: "2026-02-15",
        category: "maintenance",
        amount: 1000,
        description: "Aceite",
      })
    );
  });

  test("sample CSV templates parse cleanly with zero skipped rows", () => {
    const refillsSample = sampleCsvForTarget("refills");
    const refills = parseRefillsCsv(refillsSample.content);
    expect(refillsSample.filename).toEndWith(".csv");
    expect(refills.missingColumns).toEqual([]);
    expect(refills.missingPricingColumns).toBe(false);
    expect(refills.skipped).toBe(0);
    expect(refills.entries).toHaveLength(2);

    const expensesSample = sampleCsvForTarget("expenses");
    const expenses = parseExpensesCsv(expensesSample.content);
    expect(expensesSample.filename).toEndWith(".csv");
    expect(expenses.missingColumns).toEqual([]);
    expect(expenses.skipped).toBe(0);
    expect(expenses.entries).toHaveLength(2);
  });
});
