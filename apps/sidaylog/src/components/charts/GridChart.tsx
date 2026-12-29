import { format, getISODay, isValid, parseISO } from "date-fns";
import { getDateLocale, getLocale } from "@siloggers/core/i18n";
import {
  ChartAxes,
  buildXTicks,
  getAxisLayout,
  type AxisXTick,
  type AxisYTick,
} from "./ChartAxes.tsx";
import {
  EMPTY_STROKE_PROPS,
  EMPTY_STROKE_WIDTH,
  STANDALONE_SVG_STYLE,
  formatChartTooltip,
  resolveChartColor,
  type BaseChartProps,
  type ChartPoint,
  type ChartSvgProps,
} from "./types.ts";
import { useContainerWidth } from "./useContainerWidth.ts";

const WEEKDAYS_MON_EN = ["M", "T", "W", "T", "F", "S", "S"] as const;
const WEEKDAYS_MON_ES = ["L", "M", "X", "J", "V", "S", "D"] as const;
const LABELED_WEEKDAY_ROWS = [0, 2, 4, 6] as const;

function getWeekdaysMon() {
  return getLocale() === "es" ? WEEKDAYS_MON_ES : WEEKDAYS_MON_EN;
}

function getMondayWeekday(dateKey: string): number {
  const parsed = parseISO(dateKey);
  return isValid(parsed) ? getISODay(parsed) - 1 : 0;
}

function formatShortMonth(year: number, month: number): string {
  const parsed = parseISO(`${year}-${String(month).padStart(2, "0")}-15`);
  return format(parsed, "MMM", { locale: getDateLocale() }).replace(/\.$/, "");
}

function buildMonthXTicks(
  data: readonly ChartPoint[],
  startOffset: number,
  plotLeft: number,
  plotRight: number,
  colPitch: number
): AxisXTick[] {
  const raw: { x: number; label: string }[] = [];
  let prevYm = "";

  for (let i = 0; i < data.length; i++) {
    const key = data[i]!.key;
    const ym = key.slice(0, 7);
    if (ym === prevYm) continue;
    prevYm = ym;

    const [y, m] = ym.split("-").map(Number) as [number, number];
    if (!y || !m) continue;
    const col = Math.floor((startOffset + i) / 7);
    raw.push({
      x: plotLeft + col * colPitch,
      label: formatShortMonth(y, m),
    });
  }

  // Drop the opening partial-month label if it would collide with the next month.
  const minGap = 24;
  if (raw.length >= 2 && raw[1]!.x - raw[0]!.x < minGap) {
    raw.shift();
  }

  const ticks: AxisXTick[] = [];
  for (const item of raw) {
    if (plotRight - item.x < 18) continue;
    if (ticks.length > 0 && item.x - ticks[ticks.length - 1]!.x < minGap) {
      continue;
    }
    ticks.push({ x: item.x, label: item.label, anchor: "start" });
  }
  return ticks;
}

function getCellOpacity(
  value: number | null,
  minAbs: number,
  maxAbs: number
): number {
  if (value === null || value === 0) return 0;
  if (maxAbs === 0 || maxAbs === minAbs) return 1;
  const ratio = Math.abs(value) / maxAbs;
  return 0.3 + ratio * 0.7;
}

type GridLayoutKind = "week" | "calendar" | "year";

function getGridDimensions(data: readonly ChartPoint[]): {
  kind: GridLayoutKind;
  rows: number;
  cols: number;
  columnMajor: boolean;
  startOffset: number;
} {
  if (data.length <= 7) {
    return {
      kind: "week",
      rows: 1,
      cols: Math.max(1, data.length),
      columnMajor: false,
      startOffset: 0,
    };
  }
  const startOffset = data.length > 0 ? getMondayWeekday(data[0]!.key) : 0;
  if (data.length <= 35) {
    // Monthly calendar: 7 columns (Mon..Sun) × 5–6 week rows, filled row-by-row.
    return {
      kind: "calendar",
      rows: Math.ceil((startOffset + data.length) / 7),
      cols: 7,
      columnMajor: false,
      startOffset,
    };
  }
  // Yearly contribution grid: 7 rows (Mon..Sun) × ~53 week columns, filled column-by-column.
  return {
    kind: "year",
    rows: 7,
    cols: Math.ceil((startOffset + data.length) / 7),
    columnMajor: true,
    startOffset,
  };
}

export function GridChartSvg({
  data,
  width,
  height,
  color,
  compact = false,
  ariaLabel,
  standalone = false,
}: ChartSvgProps) {
  const fillColor = resolveChartColor(color);
  const weekdaysMon = getWeekdaysMon();

  const nonZeroAbs = data
    .map((d) => (d.value !== null && d.value !== 0 ? Math.abs(d.value) : null))
    .filter((v): v is number => v !== null);
  const isEmpty = nonZeroAbs.length === 0;
  const maxAbs = nonZeroAbs.length > 0 ? Math.max(...nonZeroAbs) : 0;
  const minAbs = nonZeroAbs.length > 0 ? Math.min(...nonZeroAbs) : 0;

  const { kind, rows, cols, columnMajor, startOffset } = getGridDimensions(data);
  const gap = kind === "year" ? 2 : kind === "calendar" ? 3 : compact ? 4 : 6;

  const yLabels = compact
    ? []
    : kind === "year"
      ? LABELED_WEEKDAY_ROWS.map((r) => weekdaysMon[r]!)
      : kind === "calendar" && data.length > 0
        ? [data[0]!.label, data[data.length - 1]!.label]
        : [];

  const layout = compact
    ? null
    : getAxisLayout({
        width,
        height,
        yLabels,
        padLeft: kind === "week" ? 6 : 8,
        padRight: 6,
        padTop: 6,
        padBottom: 5,
      });
  const plotLeft = layout ? layout.plotLeft : 0;
  const plotRight = layout ? layout.plotRight : width;
  const plotTop = layout ? layout.plotTop : 0;
  const plotWidth = layout ? layout.plotWidth : width;
  const plotHeight = layout ? layout.plotHeight : height;

  const cellWidth = Math.max(2, (plotWidth - gap * (cols - 1)) / cols);
  const cellHeight = Math.max(2, (plotHeight - gap * (rows - 1)) / rows);
  const radius = Math.min(
    8,
    Math.max(1.5, Math.min(cellWidth, cellHeight) * 0.22)
  );
  const strokeInset = EMPTY_STROKE_WIDTH / 2;

  const yTicks: AxisYTick[] = !layout
    ? []
    : kind === "year"
      ? LABELED_WEEKDAY_ROWS.map((row) => ({
          y: plotTop + row * (cellHeight + gap) + cellHeight / 2,
          label: weekdaysMon[row]!,
        }))
      : kind === "calendar" && data.length > 0
        ? [
            { y: plotTop + cellHeight / 2, label: data[0]!.label },
            {
              y: plotTop + (rows - 1) * (cellHeight + gap) + cellHeight / 2,
              label: data[data.length - 1]!.label,
            },
          ]
        : [];
  const xTicks: AxisXTick[] = !layout
    ? []
    : kind === "year"
      ? buildMonthXTicks(
          data,
          startOffset,
          plotLeft,
          plotRight,
          cellWidth + gap
        )
      : kind === "calendar"
        ? weekdaysMon.map((label, col) => ({
            x: plotLeft + col * (cellWidth + gap) + cellWidth / 2,
            label,
            anchor: "middle",
          }))
        : buildXTicks(
            data,
            (index) => plotLeft + index * (cellWidth + gap) + cellWidth / 2,
            plotLeft,
            plotRight
          );

  return (
    <svg
      xmlns={standalone ? "http://www.w3.org/2000/svg" : undefined}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={ariaLabel}
      data-empty={isEmpty ? "true" : undefined}
      className={standalone ? undefined : "d-block"}
    >
      {standalone && <style>{STANDALONE_SVG_STYLE}</style>}
      {layout && <ChartAxes layout={layout} yTicks={yTicks} xTicks={xTicks} />}
      {data.map((point, index) => {
        const slot = startOffset + index;
        const col = columnMajor ? Math.floor(slot / rows) : slot % cols;
        const row = columnMajor ? slot % rows : Math.floor(slot / cols);
        const x = plotLeft + col * (cellWidth + gap);
        const y = plotTop + row * (cellHeight + gap);
        const isToday = kind === "calendar" && !compact && index === data.length - 1;

        if (isEmpty) {
          return (
            <rect
              key={point.key}
              x={x + strokeInset}
              y={y + strokeInset}
              width={Math.max(1, cellWidth - EMPTY_STROKE_WIDTH)}
              height={Math.max(1, cellHeight - EMPTY_STROKE_WIDTH)}
              rx={radius}
              ry={radius}
              {...EMPTY_STROKE_PROPS}
              strokeOpacity={isToday ? 0.6 : EMPTY_STROKE_PROPS.strokeOpacity}
              strokeDasharray={isToday ? undefined : EMPTY_STROKE_PROPS.strokeDasharray}
              data-today={isToday ? "true" : undefined}
            />
          );
        }

        const opacity = getCellOpacity(point.value, minAbs, maxAbs);

        return (
          <rect
            key={point.key}
            x={isToday ? x + 0.5 : x}
            y={isToday ? y + 0.5 : y}
            width={isToday ? Math.max(1, cellWidth - 1) : cellWidth}
            height={isToday ? Math.max(1, cellHeight - 1) : cellHeight}
            rx={radius}
            ry={radius}
            fill={fillColor}
            fillOpacity={opacity}
            stroke={isToday ? "var(--bs-secondary-color)" : undefined}
            strokeOpacity={isToday ? 0.55 : undefined}
            strokeWidth={isToday ? 1 : undefined}
            data-today={isToday ? "true" : undefined}
          >
            <title>{formatChartTooltip(point)}</title>
          </rect>
        );
      })}
    </svg>
  );
}

export function GridChart(props: BaseChartProps) {
  const [containerRef, width] = useContainerWidth(props.compact ? 220 : 480);

  return (
    <div ref={containerRef} className="w-100" style={{ height: props.height }}>
      <GridChartSvg {...props} width={width} />
    </div>
  );
}
