import { describe, expect, test } from "bun:test";
import {
  parseCsvDateOnly,
  parseCsvRows,
  parseCsvTimestamp,
} from "../src/csv.ts";

describe("parseCsvRows", () => {
  test("handles UTF-8 BOM, CRLF, quoted commas, escaped quotes, and blank lines", () => {
    const csv =
      '\uFEFFa,b,c\r\n1,"hello, world","said ""hi"""\r\n\r\n2,"line1\nline2",ok\r\n';
    expect(parseCsvRows(csv)).toEqual([
      ["a", "b", "c"],
      ["1", "hello, world", 'said "hi"'],
      ["2", "line1\nline2", "ok"],
    ]);
  });
});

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

describe("parseCsvDateOnly", () => {
  test("preserves valid YYYY-MM-DD strings", () => {
    expect(parseCsvDateOnly("2026-03-10")).toBe("2026-03-10");
  });

  test("normalizes ISO timestamps to local YYYY-MM-DD", () => {
    const res = parseCsvDateOnly("2026-03-10T15:00:00Z");
    expect(res).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test("rejects impossible calendar dates and empty strings", () => {
    expect(parseCsvDateOnly("2026-02-29")).toBeNull();
    expect(parseCsvDateOnly("invalid")).toBeNull();
    expect(parseCsvDateOnly("")).toBeNull();
  });
});
