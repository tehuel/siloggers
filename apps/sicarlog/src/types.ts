import { t } from "./i18n/es.ts";

export const PAGES = [
  "fuel",
  "add-fuel",
  "expenses",
  "add-expense",
  "stats",
  "vehicles",
  "add-vehicle",
] as const;

export type PageName = (typeof PAGES)[number];

export const CONSUMPTION_UNITS = ["L/100km", "km/L", "MPG"] as const;
export type ConsumptionUnit = (typeof CONSUMPTION_UNITS)[number];

export function getVehicleUnits(consumptionUnit: ConsumptionUnit = "L/100km") {
  switch (consumptionUnit) {
    case "L/100km":
    case "km/L":
      return {
        distance: "km",
        volume: "L",
        consumption: consumptionUnit,
      } as const;
    case "MPG":
      return {
        distance: "mi",
        volume: "gal",
        consumption: "MPG",
      } as const;
  }
}

export const FUEL_TYPES = ["regular", "premium"] as const;
export type FuelType = (typeof FUEL_TYPES)[number];

export function getFuelTypeLabel(fuelType: FuelType): string {
  switch (fuelType) {
    case "regular":
      return t("fuelTypeRegular");
    case "premium":
      return t("fuelTypePremium");
  }
}

export const EXPENSE_CATEGORIES = [
  "maintenance",
  "repair",
  "insurance",
  "tax",
  "tolls",
  "parking",
  "other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export function getExpenseCategoryLabel(category: ExpenseCategory): string {
  switch (category) {
    case "maintenance":
      return t("categoryMaintenance");
    case "repair":
      return t("categoryRepair");
    case "insurance":
      return t("categoryInsurance");
    case "tax":
      return t("categoryTax");
    case "tolls":
      return t("categoryTolls");
    case "parking":
      return t("categoryParking");
    case "other":
      return t("categoryOther");
  }
}

export const PAGE_SIZE = 10;

export function formatNumber(value: number, maxDecimals = 0): string {
  return value.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function formatCurrency(value: number): string {
  return `$${Math.round(value).toLocaleString("es-AR")}`;
}

export function todayISO(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

export function toLocalDatetimeInputValue(raw?: string): string {
  const parsed = raw ? new Date(raw) : new Date();
  const date = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function splitHashSegments(hash: string): string[] {
  return hash
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean);
}

export function parseHash(hash: string = window.location.hash): PageName {
  const [page] = splitHashSegments(hash);
  return PAGES.includes(page as PageName) ? (page as PageName) : "stats";
}

export function parseEditId(
  hash: string = window.location.hash
): string | undefined {
  const [, id] = splitHashSegments(hash);
  return id ? decodeURIComponent(id) : undefined;
}
