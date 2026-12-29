import { format, isValid, parseISO, setHours } from "date-fns";

/**
 * Parses a timestamp cell into a canonical ISO-8601 UTC string.
 * Date-only values (`YYYY-MM-DD`) are interpreted at local noon so
 * negative UTC offsets do not shift them to the previous calendar day.
 */
export function parseCsvTimestamp(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const parsed = parseISO(trimmed);
  if (!isValid(parsed)) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return setHours(parsed, 12).toISOString();
  }
  return parsed.toISOString();
}

/**
 * Parses a date cell into a canonical `YYYY-MM-DD` string.
 * Accepts `YYYY-MM-DD` directly or full ISO-8601 timestamps (converted to local date).
 */
export function parseCsvDateOnly(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const parsed = parseISO(trimmed);
  return isValid(parsed) ? format(parsed, "yyyy-MM-dd") : null;
}

/**
 * Splits RFC-4180 CSV text into rows of cells, supporting quoted fields,
 * escaped double quotes (`""`), and embedded newlines.
 */
export function parseCsvRows(text: string): string[][] {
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

export interface CsvSample {
  filename: string;
  content: string;
}

/**
 * Triggers a client-side download of a UTF-8 CSV file.
 */
export function downloadCsvFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
