import { useEffect, useState } from "react";
import { parseEditId, parseHash, type PageName } from "../types.ts";

export interface HashRoute {
  page: PageName;
  editId: string | undefined;
}

/**
 * Tracks the active hash route (`#stats`, `#add-fuel`, `#add-fuel/:id`, etc.).
 */
export function useHashRoute(): HashRoute {
  const [route, setRoute] = useState<HashRoute>(() => ({
    page: parseHash(),
    editId: parseEditId(),
  }));

  useEffect(() => {
    const onHashChange = () => {
      setRoute({
        page: parseHash(),
        editId: parseEditId(),
      });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return route;
}
