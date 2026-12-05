import type { Database } from "bun:sqlite";
import { Hono } from "hono";
import { parseChartRange, type ChartRange, type TrackType } from "./types.ts";

interface ShareWithTrackRow {
  user_id: string;
  track_id: string;
  range: string;
  timezone: string | null;
  name: string;
  type: TrackType;
  color: string | null;
}

interface EntryMetricRow {
  value: number | null;
  timestamp: string;
}

export interface PublicDayPoint {
  date: string;
  count: number;
  total: number;
}

export interface PublicSharePayload {
  name: string;
  type: TrackType;
  color: string | null;
  range: ChartRange;
  data: PublicDayPoint[];
}

const RANGE_DAYS: Record<ChartRange, number> = {
  "7d": 7,
  "30d": 30,
  "12m": 365,
};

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

function createDateKeyFormatter(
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

function buildDateWindow(todayKey: string, days: number): string[] {
  const [y, m, d] = todayKey.split("-").map(Number) as [number, number, number];
  const dates: string[] = [];
  for (let offset = -(days - 1); offset <= 0; offset++) {
    const dt = new Date(Date.UTC(y, m - 1, d + offset));
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(dt.getUTCDate()).padStart(2, "0");
    dates.push(`${yy}-${mm}-${dd}`);
  }
  return dates;
}

function roundTotal(value: number): number {
  return Number.isInteger(value) ? value : Number(value.toFixed(6));
}

export function createSidaylogPublicRouter(
  db: Database,
  nowFn: () => Date = () => new Date()
): Hono {
  const findShare = db.query<ShareWithTrackRow, [string]>(`
    SELECT s.user_id, s.track_id, s.range, s.timezone, t.name, t.type, t.color
    FROM shares s
    JOIN tracks t ON t.id = s.track_id
    WHERE s.token = ? AND s.deleted = 0 AND t.deleted = 0 AND t.user_id = s.user_id
  `);

  const findEntries = db.query<EntryMetricRow, [string, string, string]>(`
    SELECT value, timestamp
    FROM entries
    WHERE track_id = ? AND user_id = ? AND deleted = 0 AND timestamp >= ?
    ORDER BY timestamp ASC
  `);

  return new Hono().get("/:token", (c) => {
    c.header("Access-Control-Allow-Origin", "*");

    const token = c.req.param("token");
    const share = findShare.get(token);
    if (!share) {
      return c.json({ error: "Share not found" }, 404);
    }

    const range = parseChartRange(share.range, "30d");
    const days = RANGE_DAYS[range];
    const now = nowFn();
    const formatDateKey = createDateKeyFormatter(share.timezone);
    const todayKey = formatDateKey(now);
    const dateKeys = buildDateWindow(todayKey, days);

    const buckets = new Map<string, { count: number; total: number }>(
      dateKeys.map((date) => [date, { count: 0, total: 0 }])
    );

    const sinceIso = new Date(
      now.getTime() - (days + 2) * 86_400_000
    ).toISOString();
    const entries = findEntries.all(share.track_id, share.user_id, sinceIso);

    for (const entry of entries) {
      const parsed = new Date(entry.timestamp);
      if (Number.isNaN(parsed.getTime())) continue;
      const key = formatDateKey(parsed);
      const bucket = buckets.get(key);
      if (!bucket) continue;

      bucket.count += 1;
      if (share.type === "numeric") {
        if (entry.value !== null && Number.isFinite(entry.value)) {
          bucket.total += entry.value;
        }
      } else {
        bucket.total = bucket.count;
      }
    }

    const payload: PublicSharePayload = {
      name: share.name,
      type: share.type,
      color: share.color,
      range,
      data: dateKeys.map((date) => {
        const bucket = buckets.get(date)!;
        return {
          date,
          count: bucket.count,
          total: roundTotal(bucket.total),
        };
      }),
    };

    c.header("Cache-Control", "public, max-age=300");
    return c.json(payload);
  });
}
