import { TZDate } from "@date-fns/tz";
import {
  eachDayOfInterval,
  eachMonthOfInterval,
  format,
  isValid,
  parseISO,
  startOfDay,
  startOfMonth,
  subDays,
  subMonths,
  type Locale as DateFnsLocale,
} from "date-fns";
import { getDateLocale } from "@siloggers/core/i18n";
import type { ChartPoint } from "../components/charts/types.ts";
import type { ChartMode, ChartRange, TrackType } from "../types.ts";

export type { ChartPoint };

export interface ChartEntryInput {
  value?: number | null;
  timestamp: string;
  deleted?: number;
}

const WEEKDAY_INITIALS_EN = ["S", "M", "T", "W", "T", "F", "S"] as const;
const WEEKDAY_INITIALS_ES = ["D", "L", "M", "X", "J", "V", "S"] as const;

function getWeekdayInitials(dateLocale: DateFnsLocale) {
  return dateLocale.code?.toLowerCase().startsWith("es")
    ? WEEKDAY_INITIALS_ES
    : WEEKDAY_INITIALS_EN;
}

export const RANGE_DAYS: Record<ChartRange, number> = {
  "7d": 7,
  "30d": 30,
  "12m": 365,
};

/**
 * Converts a `Date` into the requested timezone (ISO offset like `"-03:00"`,
 * IANA zone name, or `"UTC"` fallback when `null`/invalid).
 * When `timeZone` is `undefined`, returns the date unchanged (runtime local timezone).
 */
export function toZonedDate(date: Date, timeZone?: string | null): Date {
  if (timeZone === undefined) return date;
  const candidate = timeZone?.trim();
  if (candidate) {
    try {
      const zoned = new TZDate(date, candidate);
      if (isValid(zoned)) return zoned;
    } catch {
      // Fall back to UTC if stored timezone is invalid.
    }
  }
  return new TZDate(date, "UTC");
}

export function buildDateWindow(endDate: Date, days: number): Date[] {
  const end = startOfDay(endDate);
  return eachDayOfInterval({
    start: subDays(end, days - 1),
    end,
  });
}

export function roundChartTotal(value: number): number {
  return Number.isInteger(value) ? value : Number(value.toFixed(6));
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
  zonedNow: Date,
  dateLocale: DateFnsLocale
): { buckets: BucketAccumulator[]; isMonthly: boolean } {
  if (range === "12m" && mode !== "grid") {
    const endMonth = startOfMonth(zonedNow);
    const months = eachMonthOfInterval({
      start: subMonths(endMonth, 11),
      end: endMonth,
    });
    const buckets: BucketAccumulator[] = months.map((dt) => ({
      key: format(dt, "yyyy-MM"),
      label: format(dt, "MMM yyyy", { locale: dateLocale }),
      shortLabel: format(dt, "MMM", { locale: dateLocale }).replace(/\.$/, ""),
      count: 0,
      sum: 0,
      hasNumericValue: false,
      latestValue: null,
    }));
    return { buckets, isMonthly: true };
  }

  const days = RANGE_DAYS[range];
  const weekdayInitials = getWeekdayInitials(dateLocale);
  const buckets: BucketAccumulator[] = buildDateWindow(zonedNow, days).map(
    (dt) => ({
      key: format(dt, "yyyy-MM-dd"),
      label: format(dt, "d MMM", { locale: dateLocale }),
      shortLabel: days <= 7 ? weekdayInitials[dt.getDay()] : undefined,
      count: 0,
      sum: 0,
      hasNumericValue: false,
      latestValue: null,
    })
  );
  return { buckets, isMonthly: false };
}

/**
 * Aggregates track entries into normalized chart points for a given mode and timeframe.
 * - `bars` / `grid`: sums numeric values (or counts entries for habit/text tracks).
 * - `line`: takes the latest numeric value in each bucket (or entry count for habit/text tracks).
 * - Buckets with no entries yield `value: null`.
 * - When `timeZone` is omitted, uses the runtime's local timezone; otherwise uses the specified timezone (or UTC fallback).
 */
export function buildChartSeries(
  entries: readonly ChartEntryInput[],
  trackType: TrackType,
  mode: ChartMode,
  range: ChartRange,
  now: Date = new Date(),
  timeZone?: string | null,
  dateLocale: DateFnsLocale = getDateLocale()
): ChartPoint[] {
  const zonedNow = toZonedDate(now, timeZone);
  const { buckets, isMonthly } = createBuckets(mode, range, zonedNow, dateLocale);
  const byKey = new Map<string, BucketAccumulator>(
    buckets.map((bucket) => [bucket.key, bucket])
  );

  // Sort ascending so latestValue reflects the chronologically last entry in each bucket.
  const sorted = [...entries].sort((a, b) => {
    const aMs = parseISO(a.timestamp).getTime();
    const bMs = parseISO(b.timestamp).getTime();
    if (!Number.isNaN(aMs) && !Number.isNaN(bMs) && aMs !== bMs) {
      return aMs - bMs;
    }
    return a.timestamp.localeCompare(b.timestamp);
  });

  for (const entry of sorted) {
    if (entry.deleted === 1) continue;
    const parsed = parseISO(entry.timestamp);
    if (!isValid(parsed)) continue;

    const zoned = toZonedDate(parsed, timeZone);
    const key = format(zoned, isMonthly ? "yyyy-MM" : "yyyy-MM-dd");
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
        value =
          mode === "line" ? bucket.latestValue : roundChartTotal(bucket.sum);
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
