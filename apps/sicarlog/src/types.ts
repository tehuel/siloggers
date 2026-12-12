import { getFormattingLocale } from "@siloggers/core/i18n";
import { t } from "./i18n/index.ts";

export const PAGES = [
  "fuel",
  "add-fuel",
  "expenses",
  "add-expense",
  "reminders",
  "add-reminder",
  "stats",
  "vehicles",
  "add-vehicle",
  "vehicle-integrations",
  "add-webhook",
  "import",
  "settings",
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
  return value.toLocaleString(getFormattingLocale(), {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function formatCurrency(value: number): string {
  return `$${Math.round(value).toLocaleString(getFormattingLocale())}`;
}

export function formatShortDate(raw: string): string {
  const locale = getFormattingLocale();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split("-").map(Number) as [number, number, number];
    return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
      timeZone: "UTC",
    });
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  const date = parsed.toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
  const time = parsed.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${date} ${time}`;
}

export function todayISO(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

export interface HashRoute {
  page: PageName;
  editId?: string;
}

function splitHashSegments(hash: string): string[] {
  return hash
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean);
}

/**
 * Parses REST-style hash routes:
 * - `#/` -> stats
 * - `#/fuel`, `#/fuel/new`, `#/fuel/:id/edit`
 * - `#/expenses`, `#/expenses/new`, `#/expenses/:id/edit`
 * - `#/vehicles`, `#/vehicles/new`, `#/vehicles/:id/edit`
 */
export function parseRoute(hash: string = window.location.hash): HashRoute {
  const [resource, second, third, fourth] = splitHashSegments(hash);
  if (resource === "fuel") {
    if (second === "new") return { page: "add-fuel" };
    if (second && third === "edit") {
      return { page: "add-fuel", editId: decodeURIComponent(second) };
    }
    return { page: "fuel" };
  }
  if (resource === "expenses") {
    if (second === "new") return { page: "add-expense" };
    if (second && third === "edit") {
      return { page: "add-expense", editId: decodeURIComponent(second) };
    }
    return { page: "expenses" };
  }
  if (resource === "reminders") {
    if (second === "new") return { page: "add-reminder" };
    if (second && third === "edit") {
      return { page: "add-reminder", editId: decodeURIComponent(second) };
    }
    return { page: "reminders" };
  }
  if (resource === "vehicles") {
    if (second === "new") return { page: "add-vehicle" };
    if (second && third === "edit") {
      return { page: "add-vehicle", editId: decodeURIComponent(second) };
    }
    if (second && third === "integrations") {
      return { page: "vehicle-integrations", editId: decodeURIComponent(second) };
    }
    if (second && third === "webhooks" && fourth === "new") {
      return { page: "add-webhook", editId: decodeURIComponent(second) };
    }
    return { page: "vehicles" };
  }
  if (resource === "import") {
    return { page: "import" };
  }
  if (resource === "settings") {
    return { page: "settings" };
  }
  return { page: "stats" };
}
