import { useEffect, useState } from "react";

export type SidaylogRoute =
  | { page: "dashboard" }
  | { page: "track"; trackId: string }
  | { page: "webhooks"; trackId: string };

export function parseSidaylogRoute(
  hash: string = window.location.hash
): SidaylogRoute {
  const webhooksMatch = /^#\/tracks\/([^/]+)\/webhooks$/.exec(hash);
  if (webhooksMatch?.[1]) {
    return {
      page: "webhooks",
      trackId: decodeURIComponent(webhooksMatch[1]),
    };
  }
  const trackMatch = /^#\/tracks\/([^/]+)$/.exec(hash);
  if (trackMatch?.[1]) {
    return {
      page: "track",
      trackId: decodeURIComponent(trackMatch[1]),
    };
  }
  return { page: "dashboard" };
}

/**
 * Tracks the active hash route (`#/`, `#/tracks/:id`, `#/tracks/:id/webhooks`).
 */
export function useHashRoute(): SidaylogRoute {
  const [route, setRoute] = useState<SidaylogRoute>(() => parseSidaylogRoute());

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseSidaylogRoute());
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return route;
}
