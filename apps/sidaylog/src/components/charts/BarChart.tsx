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
  EMPTY_STROKE_WIDTH,
  STANDALONE_SVG_STYLE,
  formatChartTooltip,
  formatNumber,
  resolveChartColor,
  type BaseChartProps,
  type ChartSvgProps,
} from "./types.ts";
import { useContainerWidth } from "./useContainerWidth.ts";

const SKELETON_BAR_RATIOS = [0.35, 0.65, 0.45, 0.8, 0.5, 0.7, 0.4];

export function BarChartSvg({
  data,
  width,
  height,
  color,
  compact = false,
  ariaLabel,
  standalone = false,
}: ChartSvgProps) {
  const fillColor = resolveChartColor(color);

  const values = data
    .map((d) => d.value)
    .filter((v): v is number => v !== null && Number.isFinite(v));

  const isEmpty = values.length === 0;
  const rawMax = values.length > 0 ? Math.max(0, ...values) : 1;
  const rawMin = values.length > 0 ? Math.min(0, ...values) : 0;
  const { min: minVal, max: maxVal } = isEmpty
    ? { min: 0, max: 1 }
    : getNiceBounds(rawMin, rawMax);
  const span = maxVal - minVal || 1;

  const yLabels = isEmpty
    ? []
    : maxVal === minVal
      ? [formatNumber(maxVal)]
      : [formatNumber(maxVal), formatNumber(minVal)];

  const layout = compact
    ? null
    : getAxisLayout({
        width,
        height,
        yLabels,
        padLeft: 8,
        padRight: 6,
        padTop: 8,
        padBottom: 5,
      });
  const plotLeft = layout ? layout.plotLeft : 0;
  const plotRight = layout ? layout.plotRight : width;
  const plotTop = layout ? layout.plotTop : 2;
  const plotBottom = layout ? layout.plotBottom : height - 2;
  const plotWidth = layout ? layout.plotWidth : width;
  const plotHeight = layout ? layout.plotHeight : Math.max(4, height - 4);
  const zeroY = plotTop + (maxVal / span) * plotHeight;

  const count = Math.max(1, data.length);
  const gap = count > 20 ? 2 : compact ? 4 : 6;
  const barWidth = Math.max(2, (plotWidth - gap * (count - 1)) / count);
  const radius = Math.min(6, barWidth / 3);
  const strokeInset = EMPTY_STROKE_WIDTH / 2;

  const yTicks: AxisYTick[] =
    !layout || isEmpty
      ? []
      : maxVal === minVal
        ? [{ y: zeroY, label: formatNumber(maxVal) }]
        : [
            { y: plotTop, label: formatNumber(maxVal) },
            { y: plotBottom, label: formatNumber(minVal) },
          ];
  const xTicks = layout
    ? buildXTicks(
        data,
        (index) => plotLeft + index * (barWidth + gap) + barWidth / 2,
        plotLeft,
        plotRight
      )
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
      {layout && (
        <ChartAxes
          layout={layout}
          yTicks={yTicks}
          xTicks={xTicks}
          zeroY={!isEmpty && minVal < 0 && maxVal > 0 ? zeroY : null}
        />
      )}
      {isEmpty
        ? data.map((point, index) => {
            const x = plotLeft + index * (barWidth + gap);
            const ratio =
              SKELETON_BAR_RATIOS[index % SKELETON_BAR_RATIOS.length]!;
            const barH = Math.max(4, ratio * plotHeight);
            const barY = plotTop + (plotHeight - barH);

            return (
              <rect
                key={point.key}
                x={x + strokeInset}
                y={barY + strokeInset}
                width={Math.max(1, barWidth - EMPTY_STROKE_WIDTH)}
                height={Math.max(1, barH - EMPTY_STROKE_WIDTH)}
                rx={radius}
                ry={radius}
                {...EMPTY_STROKE_PROPS}
              />
            );
          })
        : data.map((point, index) => {
            const x = plotLeft + index * (barWidth + gap);

            if (point.value === null) {
              return (
                <rect
                  key={point.key}
                  x={x}
                  y={plotTop}
                  width={barWidth}
                  height={plotHeight}
                  fill={fillColor}
                  fillOpacity={0}
                >
                  <title>{formatChartTooltip(point)}</title>
                </rect>
              );
            }

            const valY = plotTop + ((maxVal - point.value) / span) * plotHeight;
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
                <title>{formatChartTooltip(point)}</title>
              </rect>
            );
          })}
    </svg>
  );
}

export function BarChart(props: BaseChartProps) {
  const [containerRef, width] = useContainerWidth(props.compact ? 220 : 480);

  return (
    <div ref={containerRef} className="w-100" style={{ height: props.height }}>
      <BarChartSvg {...props} width={width} />
    </div>
  );
}
