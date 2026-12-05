import type { Database } from "bun:sqlite";
import { Hono } from "hono";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  RANGE_DAYS,
  buildChartSeries,
  buildDateWindow,
  createDateKeyFormatter,
  roundChartTotal,
} from "./charts/aggregate.ts";
import {
  CHART_SVG_COMPONENTS,
  type ChartPoint,
} from "./components/charts/index.ts";
import {
  defaultChartMode,
  parseChartMode,
  parseChartRange,
  type ChartMode,
  type ChartRange,
  type TrackType,
} from "./types.ts";

interface ShareWithTrackRow {
  user_id: string;
  track_id: string;
  range: string;
  timezone: string | null;
  name: string;
  type: TrackType;
  color: string | null;
  chart_7d: string | null;
  chart_30d: string | null;
  chart_12m: string | null;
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

const PUBLIC_SVG_WIDTH = 480;
const PUBLIC_SVG_HEIGHT = 100;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

function sanitizeSvgColor(color: string | null): string | null {
  const trimmed = color?.trim();
  return trimmed && HEX_COLOR_RE.test(trimmed) ? trimmed : null;
}

function resolveShareChartMode(
  share: ShareWithTrackRow,
  range: ChartRange
): ChartMode {
  const raw =
    range === "7d"
      ? share.chart_7d
      : range === "30d"
        ? share.chart_30d
        : share.chart_12m;
  return parseChartMode(raw, defaultChartMode(share.type));
}

function renderPublicChartSvg(
  share: ShareWithTrackRow,
  mode: ChartMode,
  range: ChartRange,
  data: readonly ChartPoint[]
): string {
  return renderToStaticMarkup(
    React.createElement(CHART_SVG_COMPONENTS[mode], {
      data,
      width: PUBLIC_SVG_WIDTH,
      height: PUBLIC_SVG_HEIGHT,
      color: sanitizeSvgColor(share.color),
      ariaLabel: `${share.name} (${range})`,
      standalone: true,
    })
  );
}

export function createSidaylogPublicRouter(
  db: Database,
  nowFn: () => Date = () => new Date()
): Hono {
  const findShare = db.query<ShareWithTrackRow, [string]>(`
    SELECT
      s.user_id, s.track_id, s.range, s.timezone,
      t.name, t.type, t.color, t.chart_7d, t.chart_30d, t.chart_12m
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

    const rawToken = c.req.param("token");
    const isSvg = rawToken.endsWith(".svg");
    const token = isSvg ? rawToken.slice(0, -4) : rawToken;
    const share = token ? findShare.get(token) : null;
    if (!share) {
      return c.json({ error: "Share not found" }, 404);
    }

    const range = parseChartRange(share.range, "30d");
    const days = RANGE_DAYS[range];
    const now = nowFn();

    if (isSvg) {
      const mode = resolveShareChartMode(share, range);
      const isMonthly = range === "12m" && mode !== "grid";
      const lookbackDays = isMonthly ? days + 33 : days + 2;
      const sinceIso = new Date(
        now.getTime() - lookbackDays * 86_400_000
      ).toISOString();
      const entries = findEntries.all(share.track_id, share.user_id, sinceIso);
      const series = buildChartSeries(
        entries,
        share.type,
        mode,
        range,
        now,
        share.timezone
      );
      const svg = renderPublicChartSvg(share, mode, range, series);

      return c.body(svg, 200, {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      });
    }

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
          total: roundChartTotal(bucket.total),
        };
      }),
    };

    c.header("Cache-Control", "public, max-age=300");
    return c.json(payload);
  });
}
