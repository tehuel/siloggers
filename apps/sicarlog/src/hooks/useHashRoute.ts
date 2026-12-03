import { useHashRoute as useCoreHashRoute } from "@siloggers/core/hooks";
import { parseRoute, type HashRoute } from "../types.ts";

/**
 * Tracks the active REST-style hash route (`#/`, `#/fuel/new`, `#/vehicles/:id/edit`, etc.).
 */
export function useHashRoute(): HashRoute {
  return useCoreHashRoute(parseRoute);
}
