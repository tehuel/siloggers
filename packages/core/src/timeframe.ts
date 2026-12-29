import { endOfDay, isValid, parseISO, startOfDay, subDays } from "date-fns";

export const TIME_FRAMES = ["7d", "30d", "12m", "all"] as const;
export type TimeFrame = (typeof TIME_FRAMES)[number];

export function getTimeFrameStart(
  frame: TimeFrame,
  now: Date = new Date()
): Date | null {
  const today = startOfDay(now);
  switch (frame) {
    case "7d":
      return subDays(today, 6);
    case "30d":
      return subDays(today, 29);
    case "12m":
      return subDays(today, 364);
    case "all":
      return null;
  }
}

export function filterByTimeFrame<T>(
  items: readonly T[],
  getDate: (item: T) => string,
  frame: TimeFrame,
  now: Date = new Date()
): T[] {
  const start = getTimeFrameStart(frame, now);
  if (!start) return [...items];
  const end = endOfDay(now);
  return items.filter((item) => {
    const parsed = parseISO(getDate(item));
    return isValid(parsed) && parsed >= start && parsed <= end;
  });
}
