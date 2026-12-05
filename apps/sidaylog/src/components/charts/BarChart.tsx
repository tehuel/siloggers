import React from "react";
import {
  EMPTY_STROKE_PROPS,
  EMPTY_STROKE_WIDTH,
  STANDALONE_SVG_STYLE,
  formatChartTooltip,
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
  const strokeInset = EMPTY_STROKE_WIDTH / 2;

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
      {isEmpty
        ? data.map((point, index) => {
            const x = index * (barWidth + gap);
            const ratio =
              SKELETON_BAR_RATIOS[index % SKELETON_BAR_RATIOS.length]!;
            const barH = Math.max(4, ratio * plotHeight);
            const barY = padY + (plotHeight - barH);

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
            const x = index * (barWidth + gap);

            if (point.value === null) {
              return (
                <rect
                  key={point.key}
                  x={x}
                  y={padY}
                  width={barWidth}
                  height={plotHeight}
                  fill={fillColor}
                  fillOpacity={0}
                >
                  <title>{formatChartTooltip(point)}</title>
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
