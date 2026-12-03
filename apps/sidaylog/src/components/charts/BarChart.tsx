import React from "react";
import {
  EMPTY_CELL_COLOR,
  formatNumber,
  resolveChartColor,
  type BaseChartProps,
  type ChartPoint,
} from "./types.ts";
import { useContainerWidth } from "./useContainerWidth.ts";

function getTooltip(point: ChartPoint): string {
  if (point.value === null) return `${point.label}: —`;
  return `${point.label}: ${formatNumber(point.value)}`;
}

export function BarChart({
  data,
  height,
  color,
  compact = false,
  ariaLabel,
}: BaseChartProps) {
  const [containerRef, width] = useContainerWidth(compact ? 220 : 480);
  const fillColor = resolveChartColor(color);

  const values = data
    .map((d) => d.value)
    .filter((v): v is number => v !== null && Number.isFinite(v));

  const maxVal = values.length > 0 ? Math.max(0, ...values) : 1;
  const minVal = values.length > 0 ? Math.min(0, ...values) : 0;
  const span = maxVal - minVal || 1;

  const padY = 2;
  const plotHeight = Math.max(4, height - padY * 2);
  const zeroY = padY + (maxVal / span) * plotHeight;

  const count = Math.max(1, data.length);
  const gap = count > 20 ? 2 : compact ? 4 : 6;
  const barWidth = Math.max(2, (width - gap * (count - 1)) / count);
  const radius = Math.min(6, barWidth / 3);

  return (
    <div ref={containerRef} className="w-100" style={{ height }}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        className="d-block"
      >
        {data.map((point, index) => {
          const x = index * (barWidth + gap);

          if (point.value === null) {
            const placeholderH = 2;
            return (
              <rect
                key={point.key}
                x={x}
                y={Math.max(padY, zeroY - placeholderH)}
                width={barWidth}
                height={placeholderH}
                rx={1}
                fill={EMPTY_CELL_COLOR}
              >
                <title>{getTooltip(point)}</title>
              </rect>
            );
          }

          const valY = padY + ((maxVal - point.value) / span) * plotHeight;
          const barY = Math.min(valY, zeroY);
          const barH = Math.max(2, Math.abs(zeroY - valY));

          return (
            <rect
              key={point.key}
              x={x}
              y={barY}
              width={barWidth}
              height={barH}
              rx={radius}
              ry={radius}
              fill={fillColor}
            >
              <title>{getTooltip(point)}</title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
}
