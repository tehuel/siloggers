import React from "react";
import {
  EMPTY_STROKE_PROPS,
  formatNumber,
  resolveChartColor,
  type BaseChartProps,
  type ChartPoint,
} from "./types.ts";
import { useContainerWidth } from "./useContainerWidth.ts";

const SKELETON_LINE_RATIOS = [0.35, 0.58, 0.42, 0.72, 0.5, 0.65, 0.45];

function getTooltip(point: ChartPoint): string {
  if (point.value === null) return `${point.label}: —`;
  return `${point.label}: ${formatNumber(point.value)}`;
}

export function LineChart({
  data,
  height,
  color,
  compact = false,
  ariaLabel,
}: BaseChartProps) {
  const [containerRef, width] = useContainerWidth(compact ? 220 : 480);
  const strokeColor = resolveChartColor(color);

  const values = data
    .map((d) => d.value)
    .filter((v): v is number => v !== null && Number.isFinite(v));

  const hasValues = values.length > 0;
  const rawMin = hasValues ? Math.min(...values) : 0;
  const rawMax = hasValues ? Math.max(...values) : 1;
  const isFlat = rawMin === rawMax;
  const minVal = isFlat ? rawMin - 1 : rawMin;
  const maxVal = isFlat ? rawMax + 1 : rawMax;
  const span = maxVal - minVal || 1;

  const dotRadius = compact ? 2.5 : 3.5;
  const pad = dotRadius + 2;
  const plotWidth = Math.max(4, width - pad * 2);
  const plotHeight = Math.max(4, height - pad * 2);

  const xForIndex = (index: number) => {
    if (data.length <= 1) return pad + plotWidth / 2;
    return pad + (index / (data.length - 1)) * plotWidth;
  };

  const yForValue = (value: number) => {
    if (isFlat) return pad + plotHeight / 2;
    return pad + ((maxVal - value) / span) * plotHeight;
  };

  const plottedPoints = data
    .map((point, index) => {
      if (point.value === null || !Number.isFinite(point.value)) return null;
      return {
        point,
        x: xForIndex(index),
        y: yForValue(point.value),
      };
    })
    .filter(
      (item): item is { point: ChartPoint; x: number; y: number } =>
        item !== null
    );

  const isEmpty = plottedPoints.length === 0;
  const polylinePoints = plottedPoints.map((p) => `${p.x},${p.y}`).join(" ");
  const skeletonPoints = SKELETON_LINE_RATIOS.map((ratio, i) => {
    const x = pad + (i / (SKELETON_LINE_RATIOS.length - 1)) * plotWidth;
    const y = pad + (1 - ratio) * plotHeight;
    return `${x},${y}`;
  }).join(" ");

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
        {isEmpty ? (
          <polyline
            {...EMPTY_STROKE_PROPS}
            strokeLinejoin="round"
            points={skeletonPoints}
          />
        ) : (
          <>
            {plottedPoints.length >= 2 && (
              <polyline
                fill="none"
                stroke={strokeColor}
                strokeWidth={compact ? 1.75 : 2}
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
            )}

            {/* Dots rendered ONLY on days/buckets that have a value */}
            {plottedPoints.map(({ point, x, y }) => (
              <g key={point.key}>
                <circle cx={x} cy={y} r={dotRadius} fill={strokeColor} />
                <circle
                  cx={x}
                  cy={y}
                  r={Math.max(8, dotRadius * 2.5)}
                  fill="transparent"
                >
                  <title>{getTooltip(point)}</title>
                </circle>
              </g>
            ))}
          </>
        )}
      </svg>
    </div>
  );
}
