import { useEffect, useState } from "react";

function parseHashTrackId(hash: string): string | null {
  const match = /^#\/tracks\/([^/]+)$/.exec(hash);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

/**
 * Tracks the active `#/tracks/<id>` hash route, returning `null` on the dashboard.
 */
export function useHashTrackId(): string | null {
  const [activeTrackId, setActiveTrackId] = useState<string | null>(() =>
    parseHashTrackId(window.location.hash)
  );

  useEffect(() => {
    const onHashChange = () => {
      setActiveTrackId(parseHashTrackId(window.location.hash));
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return activeTrackId;
}
