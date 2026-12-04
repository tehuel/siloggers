import {
  parseCsvRows,
  parseCsvTimestamp,
  type CsvSample,
} from "@siloggers/core/csv";
import type { TrackType } from "./types.ts";

export { parseCsvTimestamp };

export interface ParsedCsvEntry {
  timestamp: string;
  value: number | null;
  note: string | null;
}

export interface CsvParseResult {
  entries: ParsedCsvEntry[];
  skipped: number;
  missingTimestampColumn: boolean;
}

/**
 * Parses CSV text with fixed header columns (`timestamp`, `value`, `note`)
 * into validated entries for the given track type, skipping invalid rows.
 */
export function parseEntriesCsv(
  text: string,
  trackType: TrackType
): CsvParseResult {
  const rows = parseCsvRows(text);
  if (rows.length === 0) {
    return { entries: [], skipped: 0, missingTimestampColumn: true };
  }

  const headers = rows[0]!.map((h) => h.trim().toLowerCase());
  const timestampIdx = headers.indexOf("timestamp");
  const valueIdx = headers.indexOf("value");
  const noteIdx = headers.indexOf("note");

  if (timestampIdx === -1) {
    return { entries: [], skipped: 0, missingTimestampColumn: true };
  }

  const entries: ParsedCsvEntry[] = [];
  let skipped = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]!;
    const timestamp = parseCsvTimestamp(row[timestampIdx] ?? "");
    if (!timestamp) {
      skipped++;
      continue;
    }

    const rawNote = noteIdx >= 0 ? (row[noteIdx] ?? "").trim() : "";

    if (trackType === "numeric") {
      const rawValue = valueIdx >= 0 ? (row[valueIdx] ?? "").trim() : "";
      if (!rawValue) {
        skipped++;
        continue;
      }
      const num = Number(rawValue);
      if (!Number.isFinite(num)) {
        skipped++;
        continue;
      }
      entries.push({ timestamp, value: num, note: rawNote || null });
    } else if (trackType === "text") {
      if (!rawNote) {
        skipped++;
        continue;
      }
      entries.push({ timestamp, value: null, note: rawNote });
    } else {
      entries.push({ timestamp, value: null, note: rawNote || null });
    }
  }

  return { entries, skipped, missingTimestampColumn: false };
}

export function entryDedupeKey(entry: {
  timestamp: string;
  value?: number | null;
  note?: string | null;
}): string {
  return JSON.stringify([entry.timestamp, entry.value ?? null, entry.note ?? null]);
}

const SAMPLE_CSV_BY_TYPE: Record<TrackType, CsvSample> = {
  habit: {
    filename: "sidaylog-habit-ejemplo.csv",
    content: [
      "timestamp,note",
      "2026-01-10T09:00:00Z,",
      "2026-01-11T09:30:00Z,Sin falta",
    ].join("\n"),
  },
  numeric: {
    filename: "sidaylog-numeric-ejemplo.csv",
    content: [
      "timestamp,value,note",
      "2026-01-10T08:00:00Z,75.4,En ayunas",
      "2026-01-11T08:00:00Z,75.1,",
    ].join("\n"),
  },
  text: {
    filename: "sidaylog-text-ejemplo.csv",
    content: [
      "timestamp,note",
      "2026-01-10T21:00:00Z,Buen día de trabajo",
      "2026-01-11T21:30:00Z,Salí a caminar 30 minutos",
    ].join("\n"),
  },
};

export function sampleCsvForTrackType(type: TrackType): CsvSample {
  return SAMPLE_CSV_BY_TYPE[type];
}
