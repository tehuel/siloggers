import {
  parseCsvDateOnly,
  parseCsvRows,
  parseCsvTimestamp,
  type CsvSample,
} from "@siloggers/core/csv";
import {
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  type ExpenseCategory,
  type FuelType,
} from "./types.ts";

export interface ParsedCsvRefill {
  date: string;
  odometer: number;
  volume: number;
  total_cost: number;
  full_tank: number;
  missed: number;
  fuel_type: FuelType | null;
  station: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
}

export interface RefillCsvParseResult {
  entries: ParsedCsvRefill[];
  skipped: number;
  missingColumns: string[];
  missingPricingColumns: boolean;
}

export interface ParsedCsvExpense {
  date: string;
  category: ExpenseCategory;
  amount: number;
  odometer: number | null;
  description: string;
}

export interface ExpenseCsvParseResult {
  entries: ParsedCsvExpense[];
  skipped: number;
  missingColumns: string[];
}

function parseNumberCell(
  raw: string | undefined
): { valid: true; value: number | null } | { valid: false } {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return { valid: true, value: null };
  const num = Number(trimmed);
  return Number.isFinite(num) ? { valid: true, value: num } : { valid: false };
}

function parseBooleanCell(
  raw: string | undefined,
  defaultValue: 0 | 1
): number | null {
  const trimmed = (raw ?? "").trim().toLowerCase();
  if (!trimmed) return defaultValue;
  if (
    trimmed === "1" ||
    trimmed === "true" ||
    trimmed === "si" ||
    trimmed === "sí" ||
    trimmed === "yes"
  ) {
    return 1;
  }
  if (trimmed === "0" || trimmed === "false" || trimmed === "no") {
    return 0;
  }
  return null;
}

function isValidCoordinates(lat: number | null, lng: number | null): boolean {
  if (lat === null && lng === null) return true;
  if (lat === null || lng === null) return false;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

function roundTwo(value: number): number {
  return Number(value.toFixed(2));
}

function resolveRefillPricing(
  volume: number | null,
  unitPrice: number | null,
  totalCost: number | null
): { volume: number; totalCost: number } | null {
  if (volume !== null && totalCost !== null) {
    if (volume <= 0 || totalCost < 0) return null;
    if (unitPrice !== null && unitPrice < 0) return null;
    return { volume, totalCost };
  }
  if (volume !== null && unitPrice !== null) {
    if (volume <= 0 || unitPrice < 0) return null;
    return { volume, totalCost: roundTwo(volume * unitPrice) };
  }
  if (totalCost !== null && unitPrice !== null) {
    if (totalCost <= 0 || unitPrice <= 0) return null;
    const computedVolume = roundTwo(totalCost / unitPrice);
    if (computedVolume <= 0) return null;
    return { volume: computedVolume, totalCost };
  }
  return null;
}

/**
 * Parses CSV text for vehicle fuel refills.
 * Requires `date`, `odometer`, and at least two of (`volume`, `unit_price`, `total_cost`).
 * Optional columns: `full_tank`, `missed`, `fuel_type`, `station`, `latitude`, `longitude`, `notes`.
 */
export function parseRefillsCsv(text: string): RefillCsvParseResult {
  const rows = parseCsvRows(text);
  if (rows.length === 0) {
    return {
      entries: [],
      skipped: 0,
      missingColumns: ["date", "odometer"],
      missingPricingColumns: true,
    };
  }

  const headers = rows[0]!.map((h) => h.trim().toLowerCase());
  const dateIdx = headers.indexOf("date");
  const odometerIdx = headers.indexOf("odometer");
  const volumeIdx = headers.indexOf("volume");
  const unitPriceIdx = headers.indexOf("unit_price");
  const totalCostIdx = headers.indexOf("total_cost");
  const fullTankIdx = headers.indexOf("full_tank");
  const missedIdx = headers.indexOf("missed");
  const fuelTypeIdx = headers.indexOf("fuel_type");
  const stationIdx = headers.indexOf("station");
  const latitudeIdx = headers.indexOf("latitude");
  const longitudeIdx = headers.indexOf("longitude");
  const notesIdx = headers.indexOf("notes");

  const missingColumns: string[] = [];
  if (dateIdx === -1) missingColumns.push("date");
  if (odometerIdx === -1) missingColumns.push("odometer");

  const pricingColumnsCount = [volumeIdx, unitPriceIdx, totalCostIdx].filter(
    (idx) => idx >= 0
  ).length;
  const missingPricingColumns = pricingColumnsCount < 2;

  if (missingColumns.length > 0 || missingPricingColumns) {
    return { entries: [], skipped: 0, missingColumns, missingPricingColumns };
  }

  const entries: ParsedCsvRefill[] = [];
  let skipped = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]!;
    const date = parseCsvTimestamp(row[dateIdx] ?? "");
    if (!date) {
      skipped++;
      continue;
    }

    const odometerCell = parseNumberCell(row[odometerIdx]);
    if (!odometerCell.valid || odometerCell.value === null || odometerCell.value <= 0) {
      skipped++;
      continue;
    }

    const volumeCell =
      volumeIdx >= 0 ? parseNumberCell(row[volumeIdx]) : { valid: true as const, value: null };
    const unitPriceCell =
      unitPriceIdx >= 0
        ? parseNumberCell(row[unitPriceIdx])
        : { valid: true as const, value: null };
    const totalCostCell =
      totalCostIdx >= 0
        ? parseNumberCell(row[totalCostIdx])
        : { valid: true as const, value: null };

    if (!volumeCell.valid || !unitPriceCell.valid || !totalCostCell.valid) {
      skipped++;
      continue;
    }

    const pricing = resolveRefillPricing(
      volumeCell.value,
      unitPriceCell.value,
      totalCostCell.value
    );
    if (!pricing) {
      skipped++;
      continue;
    }

    const fullTank = fullTankIdx >= 0 ? parseBooleanCell(row[fullTankIdx], 1) : 1;
    if (fullTank === null) {
      skipped++;
      continue;
    }

    const missed = missedIdx >= 0 ? parseBooleanCell(row[missedIdx], 0) : 0;
    if (missed === null) {
      skipped++;
      continue;
    }

    let fuelType: FuelType | null = null;
    if (fuelTypeIdx >= 0) {
      const rawFuelType = (row[fuelTypeIdx] ?? "").trim().toLowerCase();
      if (rawFuelType) {
        if (!FUEL_TYPES.includes(rawFuelType as FuelType)) {
          skipped++;
          continue;
        }
        fuelType = rawFuelType as FuelType;
      }
    }

    const latCell =
      latitudeIdx >= 0
        ? parseNumberCell(row[latitudeIdx])
        : { valid: true as const, value: null };
    const lngCell =
      longitudeIdx >= 0
        ? parseNumberCell(row[longitudeIdx])
        : { valid: true as const, value: null };
    if (
      !latCell.valid ||
      !lngCell.valid ||
      !isValidCoordinates(latCell.value, lngCell.value)
    ) {
      skipped++;
      continue;
    }

    const station = stationIdx >= 0 ? (row[stationIdx] ?? "").trim() || null : null;
    const notes = notesIdx >= 0 ? (row[notesIdx] ?? "").trim() || null : null;

    entries.push({
      date,
      odometer: odometerCell.value,
      volume: pricing.volume,
      total_cost: pricing.totalCost,
      full_tank: fullTank,
      missed,
      fuel_type: fuelType,
      station,
      latitude: latCell.value,
      longitude: lngCell.value,
      notes,
    });
  }

  return {
    entries,
    skipped,
    missingColumns: [],
    missingPricingColumns: false,
  };
}

/**
 * Parses CSV text for vehicle expenses.
 * Requires `date`, `category`, `amount`, and `description`.
 * Optional column: `odometer`.
 */
export function parseExpensesCsv(text: string): ExpenseCsvParseResult {
  const rows = parseCsvRows(text);
  if (rows.length === 0) {
    return {
      entries: [],
      skipped: 0,
      missingColumns: ["date", "category", "amount", "description"],
    };
  }

  const headers = rows[0]!.map((h) => h.trim().toLowerCase());
  const dateIdx = headers.indexOf("date");
  const categoryIdx = headers.indexOf("category");
  const amountIdx = headers.indexOf("amount");
  const descriptionIdx = headers.indexOf("description");
  const odometerIdx = headers.indexOf("odometer");

  const missingColumns: string[] = [];
  if (dateIdx === -1) missingColumns.push("date");
  if (categoryIdx === -1) missingColumns.push("category");
  if (amountIdx === -1) missingColumns.push("amount");
  if (descriptionIdx === -1) missingColumns.push("description");

  if (missingColumns.length > 0) {
    return { entries: [], skipped: 0, missingColumns };
  }

  const entries: ParsedCsvExpense[] = [];
  let skipped = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]!;
    const date = parseCsvDateOnly(row[dateIdx] ?? "");
    if (!date) {
      skipped++;
      continue;
    }

    const rawCategory = (row[categoryIdx] ?? "").trim().toLowerCase();
    if (!EXPENSE_CATEGORIES.includes(rawCategory as ExpenseCategory)) {
      skipped++;
      continue;
    }

    const amountCell = parseNumberCell(row[amountIdx]);
    if (!amountCell.valid || amountCell.value === null || amountCell.value <= 0) {
      skipped++;
      continue;
    }

    const description = (row[descriptionIdx] ?? "").trim();
    if (!description) {
      skipped++;
      continue;
    }

    let odometer: number | null = null;
    if (odometerIdx >= 0) {
      const odometerCell = parseNumberCell(row[odometerIdx]);
      if (
        !odometerCell.valid ||
        (odometerCell.value !== null && odometerCell.value < 0)
      ) {
        skipped++;
        continue;
      }
      odometer = odometerCell.value;
    }

    entries.push({
      date,
      category: rawCategory as ExpenseCategory,
      amount: amountCell.value,
      odometer,
      description,
    });
  }

  return { entries, skipped, missingColumns: [] };
}

export function refillDedupeKey(refill: {
  date: string;
  odometer: number;
  volume: number;
  total_cost: number;
  full_tank: number;
  missed?: number;
  fuel_type?: FuelType | null;
  station?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string | null;
}): string {
  return JSON.stringify([
    refill.date,
    refill.odometer,
    refill.volume,
    refill.total_cost,
    refill.full_tank,
    refill.missed ?? 0,
    refill.fuel_type ?? null,
    refill.station ?? null,
    refill.latitude ?? null,
    refill.longitude ?? null,
    refill.notes ?? null,
  ]);
}

export function expenseDedupeKey(expense: {
  date: string;
  category: ExpenseCategory;
  amount: number;
  odometer?: number | null;
  description: string;
}): string {
  return JSON.stringify([
    expense.date,
    expense.category,
    expense.amount,
    expense.odometer ?? null,
    expense.description,
  ]);
}

export type ImportTarget = "refills" | "expenses";

const SAMPLE_CSV_BY_TARGET: Record<ImportTarget, CsvSample> = {
  refills: {
    filename: "sicarlog-combustible-ejemplo.csv",
    content: [
      "date,odometer,volume,unit_price,total_cost,full_tank,missed,fuel_type,station,latitude,longitude,notes",
      "2026-01-10 10:30,45200,42.5,,63750,true,false,regular,YPF,-34.6037,-58.3816,Viaje en ruta",
      "2026-01-25 18:15,45780,38,1550,,true,false,premium,Shell,,,",
    ].join("\n"),
  },
  expenses: {
    filename: "sicarlog-gastos-ejemplo.csv",
    content: [
      "date,category,amount,description,odometer",
      "2026-01-15,maintenance,85000,Cambio de aceite y filtros,45300",
      "2026-02-01,insurance,42000,Seguro mensual,",
    ].join("\n"),
  },
};

export function sampleCsvForTarget(target: ImportTarget): CsvSample {
  return SAMPLE_CSV_BY_TARGET[target];
}
