import { useHashRoute as useCoreHashRoute } from "@siloggers/core/hooks";

export type SidaylogRoute =
  | { page: "dashboard" }
  | { page: "new-track" }
  | { page: "import" }
  | { page: "settings" }
  | { page: "track"; trackId: string }
  | { page: "edit-track"; trackId: string }
  | { page: "new-entry"; trackId: string }
  | { page: "track-integrations"; trackId: string }
  | { page: "new-webhook"; trackId: string }
  | { page: "new-share"; trackId: string };

export function parseSidaylogRoute(
  hash: string = window.location.hash
): SidaylogRoute {
  if (hash === "#/settings") {
    return { page: "settings" };
  }
  if (hash === "#/tracks/new") {
    return { page: "new-track" };
  }
  if (hash === "#/tracks/import") {
    return { page: "import" };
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
  const integrationsMatch = /^#\/tracks\/([^/]+)\/integrations$/.exec(hash);
  if (integrationsMatch?.[1]) {
    return {
      page: "track-integrations",
      trackId: decodeURIComponent(integrationsMatch[1]),
    };
  }
  const newWebhookMatch = /^#\/tracks\/([^/]+)\/webhooks\/new$/.exec(hash);
  if (newWebhookMatch?.[1]) {
    return {
      page: "new-webhook",
      trackId: decodeURIComponent(newWebhookMatch[1]),
    };
  }
  const newShareMatch = /^#\/tracks\/([^/]+)\/shares\/new$/.exec(hash);
  if (newShareMatch?.[1]) {
    return {
      page: "new-share",
      trackId: decodeURIComponent(newShareMatch[1]),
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
  return useCoreHashRoute(parseSidaylogRoute);
}
