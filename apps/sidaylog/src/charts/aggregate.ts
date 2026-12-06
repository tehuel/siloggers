import { getFormattingLocale } from "@siloggers/core/i18n";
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

function getWeekdayInitials(locale: string) {
  return locale.toLowerCase().startsWith("es")
    ? WEEKDAY_INITIALS_ES
    : WEEKDAY_INITIALS_EN;
}

export const RANGE_DAYS: Record<ChartRange, number> = {
  "7d": 7,
  "30d": 30,
  "12m": 365,
};

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatUtcDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseFixedUtcOffsetMinutes(raw: string): number | null {
  if (/^UTC$/i.test(raw)) return 0;
  const match = /^UTC([+-])(\d{1,2})(?::?(\d{2}))?$/i.exec(raw);
  if (!match) return null;
  const sign = match[1] === "-" ? -1 : 1;
  const hours = Number(match[2]);
  const minutes = match[3] ? Number(match[3]) : 0;
  if (hours > 14 || minutes >= 60) return null;
  return sign * (hours * 60 + minutes);
}

/**
 * Creates a `YYYY-MM-DD` formatter for a fixed UTC offset (e.g. `UTC-3`),
 * an IANA timezone name, or UTC fallback when `timeZone` is null/invalid.
 */
export function createDateKeyFormatter(
  timeZone: string | null
): (date: Date) => string {
  const candidate = timeZone?.trim();
  if (candidate) {
    const offsetMinutes = parseFixedUtcOffsetMinutes(candidate);
    if (offsetMinutes !== null) {
      const offsetMs = offsetMinutes * 60_000;
      return (date: Date) => formatUtcDateKey(new Date(date.getTime() + offsetMs));
    }
    try {
      const dtf = new Intl.DateTimeFormat("en-CA", {
        timeZone: candidate,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
      return (date: Date) => dtf.format(date);
    } catch {
      // Fall back to UTC if stored timezone is invalid.
    }
  }
  return formatUtcDateKey;
}

export function buildDateWindow(todayKey: string, days: number): string[] {
  const [y, m, d] = todayKey.split("-").map(Number) as [number, number, number];
  const dates: string[] = [];
  for (let offset = -(days - 1); offset <= 0; offset++) {
    dates.push(formatUtcDateKey(new Date(Date.UTC(y, m - 1, d + offset))));
  }
  return dates;
}

export function roundChartTotal(value: number): number {
  return Number.isInteger(value) ? value : Number(value.toFixed(6));
}

function formatUtcDayLabel(
  y: number,
  m: number,
  d: number,
  locale: string
): string {
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function formatUtcMonthLabel(y: number, m: number, locale: string): string {
  return new Date(Date.UTC(y, m - 1, 15, 12)).toLocaleDateString(locale, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatUtcShortMonth(y: number, m: number, locale: string): string {
  return new Date(Date.UTC(y, m - 1, 15, 12))
    .toLocaleDateString(locale, { month: "short", timeZone: "UTC" })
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
  todayKey: string,
  locale: string
): { buckets: BucketAccumulator[]; isMonthly: boolean } {
  const [y, m] = todayKey.split("-").map(Number) as [number, number];

  if (range === "12m" && mode !== "grid") {
    const buckets: BucketAccumulator[] = [];
    for (let offset = -11; offset <= 0; offset++) {
      const dt = new Date(Date.UTC(y, m - 1 + offset, 1));
      const yy = dt.getUTCFullYear();
      const mm = dt.getUTCMonth() + 1;
      buckets.push({
        key: `${yy}-${String(mm).padStart(2, "0")}`,
        label: formatUtcMonthLabel(yy, mm, locale),
        shortLabel: formatUtcShortMonth(yy, mm, locale),
        count: 0,
        sum: 0,
        hasNumericValue: false,
        latestValue: null,
      });
    }
    return { buckets, isMonthly: true };
  }

  const days = RANGE_DAYS[range];
  const weekdayInitials = getWeekdayInitials(locale);
  const buckets: BucketAccumulator[] = buildDateWindow(todayKey, days).map(
    (dateKey) => {
      const [yy, mm, dd] = dateKey.split("-").map(Number) as [
        number,
        number,
        number,
      ];
      const dt = new Date(Date.UTC(yy, mm - 1, dd));
      return {
        key: dateKey,
        label: formatUtcDayLabel(yy, mm, dd, locale),
        shortLabel:
          days <= 7 ? weekdayInitials[dt.getUTCDay()] : undefined,
        count: 0,
        sum: 0,
        hasNumericValue: false,
        latestValue: null,
      };
    }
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
  locale: string = getFormattingLocale()
): ChartPoint[] {
  const formatDateKey =
    timeZone === undefined ? toLocalDateKey : createDateKeyFormatter(timeZone);
  const todayKey = formatDateKey(now);
  const { buckets, isMonthly } = createBuckets(mode, range, todayKey, locale);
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

    const dateKey = formatDateKey(date);
    const key = isMonthly ? dateKey.slice(0, 7) : dateKey;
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
