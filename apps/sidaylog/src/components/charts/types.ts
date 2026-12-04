export interface ChartPoint {
  key: string;
  label: string;
  shortLabel?: string;
  value: number | null;
}

export interface BaseChartProps {
  data: readonly ChartPoint[];
  height: number;
  color?: string | null;
  compact?: boolean;
  ariaLabel?: string;
}

export const DEFAULT_CHART_COLOR = "var(--bs-primary)";
export const EMPTY_CELL_COLOR = "var(--bs-secondary-bg)";
export const EMPTY_STROKE_WIDTH = 1.25;
export const EMPTY_STROKE_PROPS = {
  fill: "none",
  stroke: "var(--bs-secondary-color)",
  strokeOpacity: 0.3,
  strokeWidth: EMPTY_STROKE_WIDTH,
  strokeDasharray: "0.1 3",
  strokeLinecap: "round",
} as const;

export function resolveChartColor(color?: string | null): string {
  return color?.trim() || DEFAULT_CHART_COLOR;
}

export function formatNumber(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return Number(value.toFixed(2)).toString();
}
