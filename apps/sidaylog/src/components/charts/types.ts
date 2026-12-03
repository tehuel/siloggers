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

export function resolveChartColor(color?: string | null): string {
  return color?.trim() || DEFAULT_CHART_COLOR;
}

export function formatNumber(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return Number(value.toFixed(2)).toString();
}
