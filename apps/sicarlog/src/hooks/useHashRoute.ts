import { useEffect, useState } from "react";
import { parseRoute, type HashRoute } from "../types.ts";

/**
 * Tracks the active REST-style hash route (`#/`, `#/fuel/new`, `#/vehicles/:id/edit`, etc.).
 */
export function useHashRoute(): HashRoute {
  const [route, setRoute] = useState<HashRoute>(() => parseRoute());

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRoute());
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return route;
}
