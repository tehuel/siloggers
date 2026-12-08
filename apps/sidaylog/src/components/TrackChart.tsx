import React, { useMemo } from "react";
import { getFormattingLocale } from "@siloggers/core/i18n";
import { buildChartSeries } from "../charts/aggregate.ts";
import type { EntryRecord, TrackRecord } from "../db.ts";
import type { ChartMode, ChartRange } from "../types.ts";
import { CHART_COMPONENTS } from "./charts/index.ts";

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
  const locale = getFormattingLocale();
  const data = useMemo(
    () => buildChartSeries(entries, track.type, mode, range, undefined, undefined, locale),
    [entries, track.type, mode, range, locale]
  );

  const Chart = CHART_COMPONENTS[mode];
  return (
    <Chart
      data={data}
      height={height}
      color={track.color}
      compact={compact}
      ariaLabel={`${track.name} (${range})`}
    />
  );
}
