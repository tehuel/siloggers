import { useEffect, useState } from "react";

export type SidaylogRoute =
  | { page: "dashboard" }
  | { page: "new-track" }
  | { page: "track"; trackId: string }
  | { page: "edit-track"; trackId: string }
  | { page: "new-entry"; trackId: string }
  | { page: "new-webhook"; trackId: string };

export function parseSidaylogRoute(
  hash: string = window.location.hash
): SidaylogRoute {
  if (hash === "#/tracks/new") {
    return { page: "new-track" };
  }
  const editMatch = /^#\/tracks\/([^/]+)\/edit$/.exec(hash);
  if (editMatch?.[1]) {
    return { page: "edit-track", trackId: decodeURIComponent(editMatch[1]) };
  }
  const newEntryMatch = /^#\/tracks\/([^/]+)\/entries\/new$/.exec(hash);
  if (newEntryMatch?.[1]) {
    return {
      page: "new-entry",
      trackId: decodeURIComponent(newEntryMatch[1]),
    };
  }
  const newWebhookMatch = /^#\/tracks\/([^/]+)\/webhooks\/new$/.exec(hash);
  if (newWebhookMatch?.[1]) {
    return {
      page: "new-webhook",
      trackId: decodeURIComponent(newWebhookMatch[1]),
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
 * Tracks the active REST-style hash route in Sidaylog.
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
