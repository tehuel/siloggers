export const PAGES = [
  "fuel",
  "add-fuel",
  "expenses",
  "add-expense",
  "stats",
  "vehicles",
  "add-vehicle",
] as const;

export type PageName = (typeof PAGES)[number];

export type DistanceUnit = "km" | "mi";
export type VolumeUnit = "L" | "gal";

export const PAGE_SIZE = 10;

export function todayISO(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

function splitHashSegments(hash: string): string[] {
  return hash
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean);
}

export function parseHash(hash: string = window.location.hash): PageName {
  const [page] = splitHashSegments(hash);
  return PAGES.includes(page as PageName) ? (page as PageName) : "stats";
}

export function parseEditId(
  hash: string = window.location.hash
): string | undefined {
  const [, id] = splitHashSegments(hash);
  return id ? decodeURIComponent(id) : undefined;
}
