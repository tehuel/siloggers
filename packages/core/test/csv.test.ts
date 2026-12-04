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

  test("parses local date-time with space or T separator preserving hours and minutes", () => {
    const withSpace = parseCsvTimestamp("2024-09-25 20:04");
    expect(withSpace).not.toBeNull();
    const d1 = new Date(withSpace!);
    expect(d1.getFullYear()).toBe(2024);
    expect(d1.getMonth()).toBe(8);
    expect(d1.getDate()).toBe(25);
    expect(d1.getHours()).toBe(20);
    expect(d1.getMinutes()).toBe(4);

    const withT = parseCsvTimestamp("2024-09-25T20:04:30");
    expect(withT).not.toBeNull();
    const d2 = new Date(withT!);
    expect(d2.getHours()).toBe(20);
    expect(d2.getMinutes()).toBe(4);
    expect(d2.getSeconds()).toBe(30);
  });

  test("rejects impossible calendar dates and garbage", () => {
    expect(parseCsvTimestamp("2026-02-31")).toBeNull();
    expect(parseCsvTimestamp("2026-02-31 10:00")).toBeNull();
    expect(parseCsvTimestamp("2026-03-10 25:00")).toBeNull();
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
