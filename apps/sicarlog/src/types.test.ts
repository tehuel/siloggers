import { describe, expect, test } from "bun:test";
import {
  formatCurrency,
  formatNumber,
  formatShortDate,
  getExpenseCategoryLabel,
  getFuelTypeLabel,
  getVehicleUnits,
  parseRoute,
  todayISO,
} from "./types.ts";

describe("sicarlog types & route helpers", () => {
  test("getVehicleUnits returns metric and imperial units", () => {
    expect(getVehicleUnits()).toEqual({
      distance: "km",
      volume: "L",
      consumption: "L/100km",
    });
    expect(getVehicleUnits("km/L")).toEqual({
      distance: "km",
      volume: "L",
      consumption: "km/L",
    });
    expect(getVehicleUnits("MPG")).toEqual({
      distance: "mi",
      volume: "gal",
      consumption: "MPG",
    });
  });

  test("getFuelTypeLabel and getExpenseCategoryLabel return non-empty labels", () => {
    expect(getFuelTypeLabel("regular").length).toBeGreaterThan(0);
    expect(getFuelTypeLabel("premium").length).toBeGreaterThan(0);

    for (const cat of [
      "maintenance",
      "repair",
      "insurance",
      "tax",
      "tolls",
      "parking",
      "other",
    ] as const) {
      expect(getExpenseCategoryLabel(cat).length).toBeGreaterThan(0);
    }
  });

  test("formatNumber, formatCurrency, formatShortDate, and todayISO format values", () => {
    expect(formatNumber(12.345, 1)).toContain("12");
    expect(formatCurrency(1500.6)).toStartWith("$");
    expect(formatShortDate("2026-03-10")).toContain("26");
    expect(formatShortDate("2026-03-10T14:30:00.000Z")).toContain(":");
    expect(formatShortDate("not-a-date")).toBe("not-a-date");
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test("parseRoute resolves all REST-style hash routes and defaults to stats", () => {
    expect(parseRoute("")).toEqual({ page: "stats" });
    expect(parseRoute("#/")).toEqual({ page: "stats" });
    expect(parseRoute("#/unknown")).toEqual({ page: "stats" });

    expect(parseRoute("#/fuel")).toEqual({ page: "fuel" });
    expect(parseRoute("#/fuel/new")).toEqual({ page: "add-fuel" });
    expect(parseRoute("#/fuel/f%201/edit")).toEqual({
      page: "add-fuel",
      editId: "f 1",
    });

    expect(parseRoute("#/expenses")).toEqual({ page: "expenses" });
    expect(parseRoute("#/expenses/new")).toEqual({ page: "add-expense" });
    expect(parseRoute("#/expenses/e1/edit")).toEqual({
      page: "add-expense",
      editId: "e1",
    });

    expect(parseRoute("#/reminders")).toEqual({ page: "reminders" });
    expect(parseRoute("#/reminders/new")).toEqual({ page: "add-reminder" });
    expect(parseRoute("#/reminders/rem-1/edit")).toEqual({
      page: "add-reminder",
      editId: "rem-1",
    });

    expect(parseRoute("#/vehicles")).toEqual({ page: "vehicles" });
    expect(parseRoute("#/vehicles/new")).toEqual({ page: "add-vehicle" });
    expect(parseRoute("#/vehicles/v1/edit")).toEqual({
      page: "add-vehicle",
      editId: "v1",
    });
    expect(parseRoute("#/vehicles/v1/integrations")).toEqual({
      page: "vehicle-integrations",
      editId: "v1",
    });
    expect(parseRoute("#/vehicles/v1/webhooks/new")).toEqual({
      page: "add-webhook",
      editId: "v1",
    });

    expect(parseRoute("#/import")).toEqual({ page: "import" });
    expect(parseRoute("#/settings")).toEqual({ page: "settings" });
  });
});
