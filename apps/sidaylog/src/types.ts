import { COLOR_PALETTE } from "@siloggers/core/ui";
import { t } from "./i18n/index.ts";

export type TrackType = "habit" | "numeric" | "text";

export type ChartMode = "grid" | "bars" | "line";

export type ChartRange = "7d" | "30d" | "12m";

export const CHART_MODES: readonly ChartMode[] = ["grid", "bars", "line"];

export const CHART_RANGES: readonly ChartRange[] = ["7d", "30d", "12m"];

export const TRACK_TYPES: { value: TrackType; icon: string }[] = [
  { value: "habit", icon: "check2-circle" },
  { value: "numeric", icon: "hash" },
  { value: "text", icon: "justify-left" },
];

export const TRACK_COLORS = COLOR_PALETTE;

export function defaultChartMode(type: TrackType): ChartMode {
  return type === "habit" ? "grid" : "bars";
}

export function parseChartMode(raw: unknown, fallback: ChartMode = "grid"): ChartMode {
  const val = String(raw ?? "").trim();
  return CHART_MODES.find((m) => m === val) ?? fallback;
}

export function parseChartRange(
  raw: unknown,
  fallback: ChartRange = "7d"
): ChartRange {
  const val = String(raw ?? "").trim();
  return CHART_RANGES.find((r) => r === val) ?? fallback;
}

export function parseTrackType(raw: unknown): TrackType {
  const val = String(raw ?? "").trim();
  return TRACK_TYPES.find((t) => t.value === val)?.value ?? "habit";
}

export function parseTrackColor(raw: unknown): string | null {
  const val = String(raw ?? "").trim();
  return TRACK_COLORS.some((c) => c.value === val) ? val : null;
}

export function getTrackIcon(type: TrackType): string {
  return TRACK_TYPES.find((t) => t.value === type)?.icon ?? "activity";
}

export function getTrackTypeLabel(type: TrackType): string {
  switch (type) {
    case "habit":
      return t("trackTypeHabit");
    case "numeric":
      return t("trackTypeNumeric");
    case "text":
      return t("trackTypeText");
  }
}
