import React from "react";
import {
  EMPTY_CELL_COLOR,
  EMPTY_STROKE_PROPS,
  EMPTY_STROKE_WIDTH,
  formatNumber,
  resolveChartColor,
  type BaseChartProps,
  type ChartPoint,
} from "./types.ts";
import { useContainerWidth } from "./useContainerWidth.ts";

function getCellOpacity(
  value: number | null,
  minAbs: number,
  maxAbs: number
): number {
  if (value === null || value === 0) return 1;
  if (maxAbs === 0 || maxAbs === minAbs) return 1;
  const ratio = Math.abs(value) / maxAbs;
  return 0.3 + ratio * 0.7;
}

function getGridDimensions(count: number): {
  rows: number;
  cols: number;
  columnMajor: boolean;
} {
  if (count <= 7) return { rows: 1, cols: Math.max(1, count), columnMajor: false };
  if (count <= 35) return { rows: 3, cols: Math.ceil(count / 3), columnMajor: false };
  // Yearly contribution grid: 7 rows (days of week) × N weeks, filled column-by-column.
  return { rows: 7, cols: Math.ceil(count / 7), columnMajor: true };
}

function getTooltip(point: ChartPoint): string {
  if (point.value === null) return `${point.label}: —`;
  return `${point.label}: ${formatNumber(point.value)}`;
}

export function GridChart({
  data,
  height,
  color,
  compact = false,
  ariaLabel,
}: BaseChartProps) {
  const [containerRef, width] = useContainerWidth(compact ? 220 : 480);
  const fillColor = resolveChartColor(color);

  const nonZeroAbs = data
    .map((d) => (d.value !== null && d.value !== 0 ? Math.abs(d.value) : null))
    .filter((v): v is number => v !== null);
  const isEmpty = nonZeroAbs.length === 0;
  const maxAbs = nonZeroAbs.length > 0 ? Math.max(...nonZeroAbs) : 0;
  const minAbs = nonZeroAbs.length > 0 ? Math.min(...nonZeroAbs) : 0;

  const { rows, cols, columnMajor } = getGridDimensions(data.length);
  const gap = data.length > 35 ? 2 : compact ? 4 : 6;

  const cellWidth = Math.max(2, (width - gap * (cols - 1)) / cols);
  const cellHeight = Math.max(2, (height - gap * (rows - 1)) / rows);
  const radius = Math.min(
    8,
    Math.max(1.5, Math.min(cellWidth, cellHeight) * 0.22)
  );
  const strokeInset = EMPTY_STROKE_WIDTH / 2;

  return (
    <div ref={containerRef} className="w-100" style={{ height }}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        data-empty={isEmpty ? "true" : undefined}
        className="d-block"
      >
        {data.map((point, index) => {
          const col = columnMajor ? Math.floor(index / rows) : index % cols;
          const row = columnMajor ? index % rows : Math.floor(index / cols);
          const x = col * (cellWidth + gap);
          const y = row * (cellHeight + gap);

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
              />
            );
          }

          const active = point.value !== null && point.value !== 0;
          const opacity = getCellOpacity(point.value, minAbs, maxAbs);

          return (
            <rect
              key={point.key}
              x={x}
              y={y}
              width={cellWidth}
              height={cellHeight}
              rx={radius}
              ry={radius}
              fill={active ? fillColor : EMPTY_CELL_COLOR}
              fillOpacity={active ? opacity : 1}
            >
              <title>{getTooltip(point)}</title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
}
