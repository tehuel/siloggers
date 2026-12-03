import type { TrackType } from "./types.ts";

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

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses a timestamp cell into a canonical ISO-8601 UTC string.
 * Date-only values (`YYYY-MM-DD`) are interpreted at local noon so
 * negative UTC offsets do not shift them to the previous calendar day.
 */
export function parseCsvTimestamp(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const dateOnly = DATE_ONLY_RE.exec(trimmed);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    const date = new Date(year, month - 1, day, 12, 0, 0, 0);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }
    return date.toISOString();
  }

  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/**
 * Splits RFC-4180 CSV text into rows of cells, supporting quoted fields,
 * escaped double quotes (`""`), and embedded newlines.
 */
function parseCsvRows(text: string): string[][] {
  const input = text.startsWith("\uFEFF") ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && input[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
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
