import React from "react";
import {
  ChartAxes,
  buildXTicks,
  getAxisLayout,
  getNiceBounds,
  type AxisYTick,
} from "./ChartAxes.tsx";
import {
  EMPTY_STROKE_PROPS,
  STANDALONE_SVG_STYLE,
  formatChartTooltip,
  formatNumber,
  resolveChartColor,
  type BaseChartProps,
  type ChartPoint,
  type ChartSvgProps,
} from "./types.ts";
import { useContainerWidth } from "./useContainerWidth.ts";

const SKELETON_LINE_RATIOS = [0.35, 0.58, 0.42, 0.72, 0.5, 0.65, 0.45];

export function LineChartSvg({
  data,
  width,
  height,
  color,
  compact = false,
  ariaLabel,
  standalone = false,
}: ChartSvgProps) {
  const strokeColor = resolveChartColor(color);

  const values = data
    .map((d) => d.value)
    .filter((v): v is number => v !== null && Number.isFinite(v));

  const hasValues = values.length > 0;
  const rawMin = hasValues ? Math.min(...values) : 0;
  const rawMax = hasValues ? Math.max(...values) : 1;
  const isFlat = rawMin === rawMax;
  const { min: minVal, max: maxVal } =
    !hasValues || isFlat
      ? { min: rawMin - 1, max: rawMax + 1 }
      : getNiceBounds(rawMin, rawMax);
  const span = maxVal - minVal || 1;

  const dotRadius = compact ? 2.5 : 3.5;
  const compactPad = dotRadius + 2;
  const yLabels = !hasValues
    ? []
    : isFlat
      ? [formatNumber(rawMax)]
      : [formatNumber(maxVal), formatNumber(minVal)];

  const layout = compact
    ? null
    : getAxisLayout({
        width,
        height,
        yLabels,
        padLeft: 10,
        padRight: 8,
        padTop: 8,
        padBottom: 8,
      });
  const plotLeft = layout ? layout.plotLeft : compactPad;
  const plotRight = layout ? layout.plotRight : width - compactPad;
  const plotTop = layout ? layout.plotTop : compactPad;
  const plotBottom = layout ? layout.plotBottom : height - compactPad;
  const plotWidth = layout ? layout.plotWidth : Math.max(4, width - compactPad * 2);
  const plotHeight = layout
    ? layout.plotHeight
    : Math.max(4, height - compactPad * 2);

  const xForIndex = (index: number) => {
    if (data.length <= 1) return plotLeft + plotWidth / 2;
    return plotLeft + (index / (data.length - 1)) * plotWidth;
  };

  const yForValue = (value: number) => {
    if (isFlat) return plotTop + plotHeight / 2;
    return plotTop + ((maxVal - value) / span) * plotHeight;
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
    const x = plotLeft + (i / (SKELETON_LINE_RATIOS.length - 1)) * plotWidth;
    const y = plotTop + (1 - ratio) * plotHeight;
    return `${x},${y}`;
  }).join(" ");

  const yTicks: AxisYTick[] =
    !layout || !hasValues
      ? []
      : isFlat
        ? [{ y: plotTop + plotHeight / 2, label: formatNumber(rawMax) }]
        : [
            { y: plotTop, label: formatNumber(maxVal) },
            { y: plotBottom, label: formatNumber(minVal) },
          ];
  const xTicks = layout
    ? buildXTicks(data, xForIndex, plotLeft, plotRight, true)
    : [];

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
                <title>{formatChartTooltip(point)}</title>
              </circle>
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

export function LineChart(props: BaseChartProps) {
  const [containerRef, width] = useContainerWidth(props.compact ? 220 : 480);

  return (
    <div ref={containerRef} className="w-100" style={{ height: props.height }}>
      <LineChartSvg {...props} width={width} />
    </div>
  );
}
