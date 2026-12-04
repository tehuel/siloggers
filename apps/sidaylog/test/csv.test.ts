import { describe, expect, test } from "bun:test";
import {
  entryDedupeKey,
  parseCsvTimestamp,
  parseEntriesCsv,
  sampleCsvForTrackType,
} from "../src/csv.ts";

describe("parseCsvTimestamp", () => {
  test("parses ISO timestamps to canonical UTC ISO string", () => {
    expect(parseCsvTimestamp("2026-01-15T10:30:00Z")).toBe(
      "2026-01-15T10:30:00.000Z"
    );
  });

  test("parses date-only strings at local noon without day shift", () => {
    const iso = parseCsvTimestamp("2026-03-10");
    expect(iso).not.toBeNull();
    const d = new Date(iso!);
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(10);
    expect(d.getHours()).toBe(12);
  });

  test("rejects impossible calendar dates and garbage", () => {
    expect(parseCsvTimestamp("2026-02-31")).toBeNull();
    expect(parseCsvTimestamp("not-a-date")).toBeNull();
    expect(parseCsvTimestamp("   ")).toBeNull();
  });
});

describe("parseEntriesCsv", () => {
  test("parses numeric entries regardless of column order and ignores extra columns", () => {
    const csv = [
      "extra,note,VALUE,Timestamp",
      'foo,"Corrí 5k, bien",5.5,2026-01-10T08:00:00Z',
      'bar,"",0,2026-01-11T08:00:00Z',
    ].join("\n");

    const res = parseEntriesCsv(csv, "numeric");
    expect(res.missingTimestampColumn).toBe(false);
    expect(res.skipped).toBe(0);
    expect(res.entries).toEqual([
      { timestamp: "2026-01-10T08:00:00.000Z", value: 5.5, note: "Corrí 5k, bien" },
      { timestamp: "2026-01-11T08:00:00.000Z", value: 0, note: null },
    ]);
  });

  test("handles UTF-8 BOM, CRLF, and escaped quotes", () => {
    const csv =
      '\uFEFFtimestamp,note\r\n2026-01-10T09:00:00Z,"Dijo ""hola"""\r\n\r\n';
    const res = parseEntriesCsv(csv, "text");
    expect(res.entries).toEqual([
      { timestamp: "2026-01-10T09:00:00.000Z", value: null, note: 'Dijo "hola"' },
    ]);
    expect(res.skipped).toBe(0);
  });

  test("habit tracks ignore value column and allow empty note", () => {
    const csv = "timestamp,value,note\n2026-01-10T09:00:00Z,99,\n2026-01-11T09:00:00Z,,ok";
    const res = parseEntriesCsv(csv, "habit");
    expect(res.entries).toEqual([
      { timestamp: "2026-01-10T09:00:00.000Z", value: null, note: null },
      { timestamp: "2026-01-11T09:00:00.000Z", value: null, note: "ok" },
    ]);
    expect(res.skipped).toBe(0);
  });

  test("skips invalid rows leniently for each track type", () => {
    const numericCsv = [
      "timestamp,value,note",
      "bad-date,10,x",
      "2026-01-10T09:00:00Z,abc,x",
      "2026-01-10T09:00:00Z,,x",
      "2026-01-10T09:00:00Z,42,ok",
    ].join("\n");
    const numRes = parseEntriesCsv(numericCsv, "numeric");
    expect(numRes.entries).toHaveLength(1);
    expect(numRes.skipped).toBe(3);

    const textCsv = [
      "timestamp,note",
      "2026-01-10T09:00:00Z,   ",
      "2026-01-11T09:00:00Z,hola",
    ].join("\n");
    const textRes = parseEntriesCsv(textCsv, "text");
    expect(textRes.entries).toHaveLength(1);
    expect(textRes.skipped).toBe(1);
  });

  test("flags missing timestamp column", () => {
    const res = parseEntriesCsv("date,value\n2026-01-10,5", "numeric");
    expect(res.missingTimestampColumn).toBe(true);
    expect(res.entries).toEqual([]);
  });

  test("entryDedupeKey normalizes undefined and null identically", () => {
    expect(
      entryDedupeKey({ timestamp: "2026-01-10T09:00:00.000Z", value: null, note: null })
    ).toBe(
      entryDedupeKey({ timestamp: "2026-01-10T09:00:00.000Z" })
    );
  });

  test("sample CSV templates parse cleanly for every track type", () => {
    for (const type of ["habit", "numeric", "text"] as const) {
      const sample = sampleCsvForTrackType(type);
      const res = parseEntriesCsv(sample.content, type);
      expect(sample.filename).toEndWith(".csv");
      expect(res.missingTimestampColumn).toBe(false);
      expect(res.skipped).toBe(0);
      expect(res.entries).toHaveLength(2);
    }
  });
});
