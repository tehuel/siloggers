import { describe, expect, test } from "bun:test";
import { startOfDay, subDays } from "date-fns";
import { filterByTimeFrame, getTimeFrameStart } from "./timeframe.ts";

describe("@siloggers/core timeframe", () => {
  const now = new Date(2026, 11, 27, 15, 30, 0); // 2026-12-27 15:30 local

  test("getTimeFrameStart computes inclusive local day starts", () => {
    const today = startOfDay(now);
    expect(getTimeFrameStart("7d", now)).toEqual(subDays(today, 6));
    expect(getTimeFrameStart("30d", now)).toEqual(subDays(today, 29));
    expect(getTimeFrameStart("12m", now)).toEqual(subDays(today, 364));
    expect(getTimeFrameStart("all", now)).toBeNull();
  });

  test("filterByTimeFrame handles YYYY-MM-DD, ISO timestamps, boundaries, future, and invalid dates", () => {
    const items = [
      { id: "today-iso", date: new Date(2026, 11, 27, 23, 59, 0).toISOString() },
      { id: "today-date", date: "2026-12-27" },
      { id: "day-7-start", date: "2026-12-21" },
      { id: "day-8-old", date: "2026-12-20" },
      { id: "day-30-start", date: "2026-11-28" },
      { id: "day-31-old", date: "2026-11-27" },
      { id: "day-365-start", date: "2025-12-28" },
      { id: "day-366-old", date: "2025-12-27" },
      { id: "future", date: "2026-12-28" },
      { id: "invalid", date: "not-a-date" },
    ];

    expect(
      filterByTimeFrame(items, (i) => i.date, "7d", now).map((i) => i.id)
    ).toEqual(["today-iso", "today-date", "day-7-start"]);

    expect(
      filterByTimeFrame(items, (i) => i.date, "30d", now).map((i) => i.id)
    ).toEqual([
      "today-iso",
      "today-date",
      "day-7-start",
      "day-8-old",
      "day-30-start",
    ]);

    expect(
      filterByTimeFrame(items, (i) => i.date, "12m", now).map((i) => i.id)
    ).toEqual([
      "today-iso",
      "today-date",
      "day-7-start",
      "day-8-old",
      "day-30-start",
      "day-31-old",
      "day-365-start",
    ]);

    expect(
      filterByTimeFrame(items, (i) => i.date, "all", now).map((i) => i.id)
    ).toEqual(items.map((i) => i.id));
  });
});
