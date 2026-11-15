import { t } from "./i18n/es.ts";

export type TrackType = "habit" | "numeric" | "text";

export type ChartMode = "grid" | "bars" | "line";

export const TRACK_TYPES: { value: TrackType; icon: string }[] = [
  { value: "habit", icon: "check2-circle" },
  { value: "numeric", icon: "hash" },
  { value: "text", icon: "justify-left" },
];

export const TRACK_COLORS: { value: string; label: string }[] = [
  { value: "#dc3545", label: "Rojo" },
  { value: "#fd7e14", label: "Naranja" },
  { value: "#ffc107", label: "Amarillo" },
  { value: "#198754", label: "Verde" },
  { value: "#0dcaf0", label: "Cian" },
  { value: "#0d6efd", label: "Azul" },
  { value: "#6f42c1", label: "Violeta" },
  { value: "#d63384", label: "Rosa" },
];

export function defaultChartMode(type: TrackType): ChartMode {
  return type === "habit" ? "grid" : "bars";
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
