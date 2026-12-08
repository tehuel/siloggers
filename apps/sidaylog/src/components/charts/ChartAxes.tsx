import React from "react";
import type { ChartPoint } from "./types.ts";

export interface AxisYTick {
  y: number;
  label: string;
}

export interface AxisXTick {
  x: number;
  label: string;
  anchor: "start" | "middle" | "end";
}

export interface AxisLayout {
  axisX: number;
  axisY: number;
  axisTop: number;
  axisRight: number;
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
  plotWidth: number;
  plotHeight: number;
}

const AXIS_FONT_SIZE = 9.5;
const X_AXIS_HEIGHT = 18;
const Y_LABEL_GAP = 6;
const CHAR_WIDTH = 6;

export function getNiceBounds(
  rawMin: number,
  rawMax: number
): { min: number; max: number } {
  const span = rawMax - rawMin;
  if (!Number.isFinite(span) || span <= 0) {
    return { min: rawMin, max: rawMax === rawMin ? rawMin + 1 : rawMax };
  }

  const rough = span / 3;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const frac = rough / pow;
  const mult = frac < 1.5 ? 1 : frac < 3 ? 2 : frac < 7 ? 5 : 10;
  const maxAbs = Math.max(Math.abs(rawMin), Math.abs(rawMax));
  const step = maxAbs >= 1 ? Math.max(1, mult * pow) : mult * pow;

  const min = Number((Math.floor(rawMin / step + 1e-9) * step).toPrecision(12)) || 0;
  const max = Number((Math.ceil(rawMax / step - 1e-9) * step).toPrecision(12)) || 0;
  return { min, max };
}

export function getAxisLayout({
  width,
  height,
  yLabels,
  padLeft = 8,
  padRight = 6,
  padTop = 8,
  padBottom = 5,
}: {
  width: number;
  height: number;
  yLabels: readonly string[];
  padLeft?: number;
  padRight?: number;
  padTop?: number;
  padBottom?: number;
}): AxisLayout {
  const maxChars = yLabels.reduce((m, l) => Math.max(m, l.length), 0);
  const gutterLeft =
    yLabels.length > 0
      ? Math.max(16, Math.ceil(maxChars * CHAR_WIDTH) + Y_LABEL_GAP + 2)
      : 0;
  const axisX = gutterLeft + 0.5;
  const axisY = height - X_AXIS_HEIGHT - 0.5;
  const axisTop = Math.max(1, padTop - 4);
  const axisRight = width - 0.5;

  const plotLeft = axisX + padLeft;
  const plotRight = Math.max(plotLeft + 4, axisRight - padRight);
  const plotTop = padTop;
  const plotBottom = Math.max(plotTop + 4, axisY - padBottom);

  return {
    axisX,
    axisY,
    axisTop,
    axisRight,
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
    plotWidth: Math.max(4, plotRight - plotLeft),
    plotHeight: Math.max(4, plotBottom - plotTop),
  };
}

export function buildXTicks(
  data: readonly ChartPoint[],
  xForIndex: (index: number) => number,
  plotLeft: number,
  plotRight: number,
  edgeAligned = false
): AxisXTick[] {
  if (data.length === 0) return [];

  const allHaveShort = data.every((d) => Boolean(d.shortLabel));
  if (allHaveShort) {
    if (data.length === 1) {
      return [{ x: xForIndex(0), label: data[0]!.shortLabel!, anchor: "middle" }];
    }
    const step = data.length > 7 && plotRight - plotLeft < 260 ? 2 : 1;
    const ticks: AxisXTick[] = [];
    for (let i = 0; i < data.length; i += step) {
      const label = data[i]!.shortLabel!;
      let anchor: AxisXTick["anchor"] = "middle";
      let x = xForIndex(i);
      if (edgeAligned && label.length > 1) {
        if (i === 0) {
          anchor = "start";
          x = plotLeft;
        } else if (i === data.length - 1) {
          anchor = "end";
          x = plotRight;
        }
      }
      ticks.push({ x, label, anchor });
    }
    return ticks;
  }

  if (data.length === 1) {
    return [{ x: xForIndex(0), label: data[0]!.label, anchor: "middle" }];
  }

  return [
    { x: plotLeft, label: data[0]!.label, anchor: "start" },
    { x: plotRight, label: data[data.length - 1]!.label, anchor: "end" },
  ];
}

interface ChartAxesProps {
  layout: AxisLayout;
  yTicks?: readonly AxisYTick[];
  xTicks?: readonly AxisXTick[];
  zeroY?: number | null;
}

export function ChartAxes({
  layout,
  yTicks = [],
  xTicks = [],
  zeroY = null,
}: ChartAxesProps) {
  const { axisX, axisY, axisTop, axisRight } = layout;

  return (
    <g data-axes="true" aria-hidden="true">
      <line
        x1={axisX}
        y1={axisTop}
        x2={axisX}
        y2={axisY}
        stroke="var(--bs-secondary-color)"
        strokeOpacity={0.25}
        strokeWidth={1}
      />
      <line
        x1={axisX}
        y1={axisY}
        x2={axisRight}
        y2={axisY}
        stroke="var(--bs-secondary-color)"
        strokeOpacity={0.25}
        strokeWidth={1}
      />
      {zeroY !== null && (
        <line
          x1={axisX}
          y1={zeroY}
          x2={axisRight}
          y2={zeroY}
          stroke="var(--bs-secondary-color)"
          strokeOpacity={0.2}
          strokeWidth={1}
          strokeDasharray="2 2"
        />
      )}
      {yTicks.map((tick, i) => (
        <text
          key={`y-${i}`}
          x={axisX - Y_LABEL_GAP}
          y={tick.y}
          textAnchor="end"
          dominantBaseline="central"
          fontSize={AXIS_FONT_SIZE}
          fill="var(--bs-secondary-color)"
          fillOpacity={0.65}
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {tick.label}
        </text>
      ))}
      {xTicks.map((tick, i) => (
        <text
          key={`x-${i}`}
          x={tick.x}
          y={axisY + 13}
          textAnchor={tick.anchor}
          fontSize={AXIS_FONT_SIZE}
          fill="var(--bs-secondary-color)"
          fillOpacity={0.65}
        >
          {tick.label}
        </text>
      ))}
    </g>
  );
}
