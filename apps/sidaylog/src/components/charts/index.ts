import type React from "react";
import type { ChartMode } from "../../types.ts";
import { BarChart, BarChartSvg } from "./BarChart.tsx";
import { GridChart, GridChartSvg } from "./GridChart.tsx";
import { LineChart, LineChartSvg } from "./LineChart.tsx";
import type { BaseChartProps, ChartSvgProps } from "./types.ts";

export { BarChart, BarChartSvg, GridChart, GridChartSvg, LineChart, LineChartSvg };
export type { BaseChartProps, ChartPoint, ChartSvgProps } from "./types.ts";

export const CHART_COMPONENTS: Record<
  ChartMode,
  React.ComponentType<BaseChartProps>
> = {
  bars: BarChart,
  line: LineChart,
  grid: GridChart,
};

export const CHART_SVG_COMPONENTS: Record<
  ChartMode,
  React.ComponentType<ChartSvgProps>
> = {
  bars: BarChartSvg,
  line: LineChartSvg,
  grid: GridChartSvg,
};
