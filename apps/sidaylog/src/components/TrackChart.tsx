import React, { useMemo } from "react";
import { buildChartSeries } from "../charts/aggregate.ts";
import type { EntryRecord, TrackRecord } from "../db.ts";
import type { ChartMode, ChartRange } from "../types.ts";
import { BarChart, GridChart, LineChart } from "./charts/index.ts";

interface TrackChartProps {
  track: Pick<TrackRecord, "name" | "type" | "color">;
  entries: readonly EntryRecord[];
  mode: ChartMode;
  range: ChartRange;
  height: number;
  compact?: boolean;
}

export function TrackChart({
  track,
  entries,
  mode,
  range,
  height,
  compact = false,
}: TrackChartProps) {
  const data = useMemo(
    () => buildChartSeries(entries, track.type, mode, range),
    [entries, track.type, mode, range]
  );

  const ariaLabel = `${track.name} (${range})`;

  switch (mode) {
    case "bars":
      return (
        <BarChart
          data={data}
          height={height}
          color={track.color}
          compact={compact}
          ariaLabel={ariaLabel}
        />
      );
    case "line":
      return (
        <LineChart
          data={data}
          height={height}
          color={track.color}
          compact={compact}
          ariaLabel={ariaLabel}
        />
      );
    case "grid":
      return (
        <GridChart
          data={data}
          height={height}
          color={track.color}
          compact={compact}
          ariaLabel={ariaLabel}
        />
      );
  }
}
