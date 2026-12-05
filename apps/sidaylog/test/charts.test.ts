import { describe, expect, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buildChartSeries } from "../src/charts/aggregate.ts";
import { BarChart, GridChart, LineChart } from "../src/components/charts/index.ts";
import type { EntryRecord } from "../src/db.ts";

function makeEntry(
  overrides: Partial<EntryRecord> & { timestamp: string }
): EntryRecord {
  return {
    id: crypto.randomUUID(),
    track_id: "track-1",
    value: null,
    note: null,
    updated_at: Date.now(),
    deleted: 0,
    synced: 0,
    ...overrides,
  };
}

describe("buildChartSeries", () => {
  const now = new Date(2026, 11, 3, 15, 0, 0); // 2026-12-03 15:00 local

  test("7d bar chart sums numeric entries per day and leaves empty days null", () => {
    const entries = [
      makeEntry({
        timestamp: new Date(2026, 11, 1, 8, 0, 0).toISOString(),
        value: 2,
      }),
      makeEntry({
        timestamp: new Date(2026, 11, 1, 18, 0, 0).toISOString(),
        value: 3.5,
      }),
      makeEntry({
        timestamp: new Date(2026, 11, 3, 10, 0, 0).toISOString(),
        value: 4,
      }),
      makeEntry({
        timestamp: new Date(2026, 11, 3, 11, 0, 0).toISOString(),
        value: 99,
        deleted: 1,
      }),
    ];

    const series = buildChartSeries(entries, "numeric", "bars", "7d", now);
    expect(series).toHaveLength(7);
    expect(series[0]!.key).toBe("2026-11-27");
    expect(series[6]!.key).toBe("2026-12-03");

    const dec1 = series.find((p) => p.key === "2026-12-01");
    const dec2 = series.find((p) => p.key === "2026-12-02");
    const dec3 = series.find((p) => p.key === "2026-12-03");

    expect(dec1?.value).toBe(5.5);
    expect(dec2?.value).toBeNull();
    expect(dec3?.value).toBe(4);
  });

  test("line chart takes the latest numeric value chronologically per bucket", () => {
    // Pass entries out of chronological order to verify sorting.
    const entries = [
      makeEntry({
        timestamp: new Date(2026, 11, 3, 19, 0, 0).toISOString(),
        value: 78.2,
      }),
      makeEntry({
        timestamp: new Date(2026, 11, 3, 7, 0, 0).toISOString(),
        value: 79.1,
      }),
      makeEntry({
        timestamp: new Date(2026, 11, 1, 9, 0, 0).toISOString(),
        value: 80,
      }),
    ];

    const series = buildChartSeries(entries, "numeric", "line", "7d", now);
    expect(series.find((p) => p.key === "2026-12-01")?.value).toBe(80);
    expect(series.find((p) => p.key === "2026-12-02")?.value).toBeNull();
    expect(series.find((p) => p.key === "2026-12-03")?.value).toBe(78.2);
  });

  test("habit and text tracks support grid, bars, and line using entry counts", () => {
    const entries = [
      makeEntry({
        timestamp: new Date(2026, 11, 3, 8, 0, 0).toISOString(),
        note: "morning",
      }),
      makeEntry({
        timestamp: new Date(2026, 11, 3, 20, 0, 0).toISOString(),
        note: "evening",
      }),
    ];

    for (const trackType of ["habit", "text"] as const) {
      for (const mode of ["grid", "bars", "line"] as const) {
        const series = buildChartSeries(entries, trackType, mode, "7d", now);
        expect(series[6]!.value).toBe(2);
        expect(series[5]!.value).toBeNull();
      }
    }
  });

  test("12m uses 365 daily buckets for grid and 12 monthly buckets for bars/line", () => {
    const entries = [
      makeEntry({
        timestamp: new Date(2026, 0, 15, 10, 0, 0).toISOString(),
        value: 10,
      }),
      makeEntry({
        timestamp: new Date(2026, 0, 20, 10, 0, 0).toISOString(),
        value: 15,
      }),
    ];

    const gridSeries = buildChartSeries(entries, "numeric", "grid", "12m", now);
    expect(gridSeries).toHaveLength(365);

    const barSeries = buildChartSeries(entries, "numeric", "bars", "12m", now);
    expect(barSeries).toHaveLength(12);
    expect(barSeries.find((p) => p.key === "2026-01")?.value).toBe(25);

    const lineSeries = buildChartSeries(entries, "numeric", "line", "12m", now);
    expect(lineSeries).toHaveLength(12);
    expect(lineSeries.find((p) => p.key === "2026-01")?.value).toBe(15);
  });
});

describe("SVG chart components", () => {
  const sampleData = [
    { key: "2026-12-01", label: "1 dic", shortLabel: "M", value: 10 },
    { key: "2026-12-02", label: "2 dic", shortLabel: "X", value: null },
    { key: "2026-12-03", label: "3 dic", shortLabel: "J", value: 20 },
  ];

  test("LineChart renders dots only on points with values and respects fixed height", () => {
    const html = renderToStaticMarkup(
      React.createElement(LineChart, { data: sampleData, height: 160 })
    );

    expect(html).toContain('height="160"');
    // Each non-null point renders 1 visible dot + 1 transparent hit target = 2 circles per point.
    const visibleDots = html.match(/<circle[^>]*r="3\.5"/g) ?? [];
    expect(visibleDots).toHaveLength(2);
    expect(html).toContain("<polyline");
  });

  test("BarChart and GridChart render SVG with fixed height", () => {
    const barHtml = renderToStaticMarkup(
      React.createElement(BarChart, { data: sampleData, height: 36, compact: true })
    );
    const gridHtml = renderToStaticMarkup(
      React.createElement(GridChart, { data: sampleData, height: 36, compact: true })
    );

    expect(barHtml).toContain('height="36"');
    expect(barHtml).toContain('fill-opacity="0"');
    expect(gridHtml).toContain('height="36"');
    expect(gridHtml).toContain('fill-opacity="0"');
    expect(gridHtml).toContain('fill-opacity="1"');
  });

  test("all chart components render a dashed skeleton when data has no values", () => {
    const emptyData = [
      { key: "2026-12-01", label: "1 dic", value: null },
      { key: "2026-12-02", label: "2 dic", value: null },
      { key: "2026-12-03", label: "3 dic", value: null },
    ];

    for (const Component of [BarChart, LineChart, GridChart]) {
      const html = renderToStaticMarkup(
        React.createElement(Component, { data: emptyData, height: 100 })
      );
      expect(html).toContain('data-empty="true"');
      expect(html).toContain('fill="none"');
      expect(html).toContain("stroke-dasharray=");
    }
  });
});
