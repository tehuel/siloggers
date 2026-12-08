import { describe, expect, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buildChartSeries } from "../src/charts/aggregate.ts";
import { getNiceBounds } from "../src/components/charts/ChartAxes.tsx";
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

  test("BarChart and LineChart render minimalist coordinate axes and labels when not compact", () => {
    const barHtml = renderToStaticMarkup(
      React.createElement(BarChart, { data: sampleData, height: 100 })
    );
    expect(barHtml).toContain('data-axes="true"');
    expect(barHtml).toContain(">20</text>");
    expect(barHtml).toContain(">0</text>");
    expect(barHtml).toContain(">M</text>");
    expect(barHtml).toContain(">J</text>");

    const lineHtml = renderToStaticMarkup(
      React.createElement(LineChart, { data: sampleData, height: 100 })
    );
    expect(lineHtml).toContain('data-axes="true"');
    expect(lineHtml).toContain(">20</text>");
    expect(lineHtml).toContain(">10</text>");

    // Series without shortLabel (e.g. 30d) shows only start and end labels
    const rangeData = [
      { key: "2026-11-04", label: "4 nov", value: 5 },
      { key: "2026-11-18", label: "18 nov", value: 12 },
      { key: "2026-12-03", label: "3 dic", value: 8 },
    ];
    const rangeHtml = renderToStaticMarkup(
      React.createElement(LineChart, { data: rangeData, height: 100 })
    );
    expect(rangeHtml).toContain(">4 nov</text>");
    expect(rangeHtml).toContain(">3 dic</text>");
    expect(rangeHtml).not.toContain(">18 nov</text>");

    // Compact mode (dashboard) omits axes so the chart uses 100% of the space
    for (const Component of [BarChart, LineChart, GridChart]) {
      const compactHtml = renderToStaticMarkup(
        React.createElement(Component, { data: sampleData, height: 24, compact: true })
      );
      expect(compactHtml).not.toContain('data-axes="true"');
      expect(compactHtml).not.toContain("<text");
    }

    // Flat line chart renders only the single actual value on Y axis
    const flatData = [{ key: "2026-12-01", label: "1 dic", shortLabel: "M", value: 80 }];
    const flatHtml = renderToStaticMarkup(
      React.createElement(LineChart, { data: flatData, height: 100 })
    );
    expect(flatHtml).toContain(">80</text>");
    expect(flatHtml).not.toContain(">81</text>");
    expect(flatHtml).not.toContain(">79</text>");
  });

  test("GridChart renders calendar (30d) and contribution (12m) axes starting Monday", () => {
    const now = new Date(2026, 11, 3, 15, 0, 0);

    // 7d: X day initials only
    const grid7d = renderToStaticMarkup(
      React.createElement(GridChart, { data: sampleData, height: 100 })
    );
    expect(grid7d).toContain('data-axes="true"');
    expect(grid7d).toContain(">M</text>");
    expect(grid7d).toContain(">J</text>");

    // 30d: calendar with 7 weekday columns (Mon..Sun) on X and start/end dates on Y
    const series30d = buildChartSeries([], "habit", "grid", "30d", now);
    const grid30d = renderToStaticMarkup(
      React.createElement(GridChart, { data: series30d, height: 100 })
    );
    expect(grid30d).toContain('data-axes="true"');
    expect(grid30d).toContain('text-anchor="middle"');
    expect(grid30d).toContain(">L</text>");
    expect(grid30d).toContain(">X</text>");
    expect(grid30d).toContain(">V</text>");
    expect(grid30d).toContain(">D</text>");
    expect(grid30d).toContain(`>${series30d[0]!.label}</text>`);
    expect(grid30d).toContain(`>${series30d[series30d.length - 1]!.label}</text>`);
    expect(grid30d).toContain('data-today="true"');

    // 12m: 7×53 contribution grid with weekday Y labels and short month X labels
    const series12m = buildChartSeries([], "habit", "grid", "12m", now);
    const grid12m = renderToStaticMarkup(
      React.createElement(GridChart, { data: series12m, height: 100 })
    );
    expect(grid12m).toContain('data-axes="true"');
    expect(grid12m).not.toContain('data-today="true"');
    expect(grid12m).toContain(">L</text>");
    expect(grid12m).toContain(">ene</text>");
    expect(grid12m).toContain(">jun</text>");
  });

  test("Y axis scales use round bounds via getNiceBounds", () => {
    expect(getNiceBounds(0, 1.75)).toEqual({ min: 0, max: 2 });
    expect(getNiceBounds(0, 1.2)).toEqual({ min: 0, max: 2 });
    expect(getNiceBounds(0, 0.75)).toEqual({ min: 0, max: 0.8 });
    expect(getNiceBounds(0, 43)).toEqual({ min: 0, max: 50 });
    expect(getNiceBounds(0, 87)).toEqual({ min: 0, max: 100 });
    expect(getNiceBounds(77.6, 78.8)).toEqual({ min: 77, max: 79 });
    expect(getNiceBounds(76, 78.5)).toEqual({ min: 76, max: 79 });
    expect(getNiceBounds(-3.2, 5.7)).toEqual({ min: -4, max: 6 });

    const barHtml = renderToStaticMarkup(
      React.createElement(BarChart, {
        data: [
          { key: "2026-12-01", label: "1 dic", shortLabel: "M", value: 1.75 },
          { key: "2026-12-02", label: "2 dic", shortLabel: "X", value: 0.5 },
        ],
        height: 100,
      })
    );
    expect(barHtml).toContain(">2</text>");
    expect(barHtml).toContain(">0</text>");

    const lineHtml = renderToStaticMarkup(
      React.createElement(LineChart, {
        data: [
          { key: "2026-12-01", label: "1 dic", shortLabel: "M", value: 76.2 },
          { key: "2026-12-02", label: "2 dic", shortLabel: "X", value: 78.5 },
        ],
        height: 100,
      })
    );
    expect(lineHtml).toContain(">79</text>");
    expect(lineHtml).toContain(">76</text>");
  });
});
