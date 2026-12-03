import type { EntryRecord } from "../db.ts";
import type { ChartPoint } from "../components/charts/types.ts";
import type { ChartMode, ChartRange, TrackType } from "../types.ts";

export type { ChartPoint };

const WEEKDAY_INITIALS = ["D", "L", "M", "X", "J", "V", "S"] as const;

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function toLocalMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function addLocalDays(base: Date, delta: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
}

function addLocalMonths(base: Date, delta: number): Date {
  return new Date(base.getFullYear(), base.getMonth() + delta, 1);
}

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
  });
}

function formatMonthLabel(date: Date): string {
  return date.toLocaleDateString("es-AR", {
    month: "short",
    year: "numeric",
  });
}

function formatShortMonth(date: Date): string {
  return date
    .toLocaleDateString("es-AR", { month: "short" })
    .replace(/\.$/, "");
}

interface BucketAccumulator {
  key: string;
  label: string;
  shortLabel?: string;
  count: number;
  sum: number;
  hasNumericValue: boolean;
  latestValue: number | null;
}

function createBuckets(
  mode: ChartMode,
  range: ChartRange,
  now: Date
): { buckets: BucketAccumulator[]; isMonthly: boolean } {
  if (range === "12m" && mode !== "grid") {
    const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const buckets: BucketAccumulator[] = [];
    for (let offset = -11; offset <= 0; offset++) {
      const date = addLocalMonths(startMonth, offset);
      buckets.push({
        key: toLocalMonthKey(date),
        label: formatMonthLabel(date),
        shortLabel: formatShortMonth(date),
        count: 0,
        sum: 0,
        hasNumericValue: false,
        latestValue: null,
      });
    }
    return { buckets, isMonthly: true };
  }

  const days = range === "7d" ? 7 : range === "30d" ? 30 : 365;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const buckets: BucketAccumulator[] = [];
  for (let offset = -(days - 1); offset <= 0; offset++) {
    const date = addLocalDays(today, offset);
    buckets.push({
      key: toLocalDateKey(date),
      label: formatDayLabel(date),
      shortLabel:
        days <= 7 ? WEEKDAY_INITIALS[date.getDay()] : undefined,
      count: 0,
      sum: 0,
      hasNumericValue: false,
      latestValue: null,
    });
  }
  return { buckets, isMonthly: false };
}

/**
 * Aggregates track entries into normalized chart points for a given mode and timeframe.
 * - `bars` / `grid`: sums numeric values (or counts entries for habit/text tracks).
 * - `line`: takes the latest numeric value in each bucket (or entry count for habit/text tracks).
 * - Buckets with no entries yield `value: null`.
 */
export function buildChartSeries(
  entries: readonly EntryRecord[],
  trackType: TrackType,
  mode: ChartMode,
  range: ChartRange,
  now: Date = new Date()
): ChartPoint[] {
  const { buckets, isMonthly } = createBuckets(mode, range, now);
  const byKey = new Map<string, BucketAccumulator>(
    buckets.map((bucket) => [bucket.key, bucket])
  );

  // Sort ascending so latestValue reflects the chronologically last entry in each bucket.
  const sorted = [...entries].sort((a, b) => {
    const aMs = Date.parse(a.timestamp);
    const bMs = Date.parse(b.timestamp);
    if (!Number.isNaN(aMs) && !Number.isNaN(bMs) && aMs !== bMs) {
      return aMs - bMs;
    }
    return a.timestamp.localeCompare(b.timestamp);
  });

  for (const entry of sorted) {
    if (entry.deleted === 1) continue;
    const date = new Date(entry.timestamp);
    if (Number.isNaN(date.getTime())) continue;

    const key = isMonthly ? toLocalMonthKey(date) : toLocalDateKey(date);
    const bucket = byKey.get(key);
    if (!bucket) continue;

    bucket.count += 1;
    if (
      trackType === "numeric" &&
      entry.value !== null &&
      entry.value !== undefined &&
      Number.isFinite(entry.value)
    ) {
      bucket.sum += entry.value;
      bucket.hasNumericValue = true;
      bucket.latestValue = entry.value;
    }
  }

  return buckets.map((bucket) => {
    let value: number | null = null;
    if (trackType === "numeric") {
      if (bucket.hasNumericValue) {
        value = mode === "line" ? bucket.latestValue : bucket.sum;
      }
    } else if (bucket.count > 0) {
      value = bucket.count;
    }

    return {
      key: bucket.key,
      label: bucket.label,
      shortLabel: bucket.shortLabel,
      value,
    };
  });
}

export function formatChartValue(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return Number(value.toFixed(2)).toString();
}
