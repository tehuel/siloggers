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

export interface ChartSvgProps extends BaseChartProps {
  width: number;
  standalone?: boolean;
}

export const DEFAULT_CHART_COLOR = "var(--bs-primary)";
export const STANDALONE_SVG_STYLE =
  "svg{font-family:system-ui,-apple-system,sans-serif;--bs-primary:#0d6efd;--bs-secondary-color:#6c757d}@media (prefers-color-scheme:dark){svg{--bs-primary:#6ea8fe;--bs-secondary-color:#adb5bd}}";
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

export function formatChartTooltip(point: ChartPoint): string {
  if (point.value === null) return `${point.label}: —`;
  return `${point.label}: ${formatNumber(point.value)}`;
}
