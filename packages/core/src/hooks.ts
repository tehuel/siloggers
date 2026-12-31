import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { Table } from "dexie";
import { useLiveQuery } from "dexie-react-hooks";
import {
  DEFAULT_LOCALE,
  getLocale,
  setLocale,
  subscribeLocale,
} from "./i18n.ts";
import {
  clearLocalSession,
  getCachedUser,
  syncAuthSession,
} from "./sync.ts";

/**
 * Manages cached/verified user session, online/offline state,
 * manual/automatic sync, and unsynced local record count across Dexie tables.
 */
export function useAuthSync(
  tables: readonly Table<any, string>[],
  syncWithServer: () => Promise<boolean>
) {
  const [user, setUser] = useState<string | null>(() => getCachedUser());
  const [authChecked, setAuthChecked] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [initialSyncDone, setInitialSyncDone] = useState(false);

  const unsyncedCount = useLiveQuery(
    async () => {
      const counts = await Promise.all(
        tables.map((table) => table.where("synced").equals(0).count())
      );
      return counts.reduce((sum, c) => sum + c, 0);
    },
    [tables],
    0
  );

  const triggerSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      await syncWithServer();
    } finally {
      setIsSyncing(false);
    }
  }, [syncWithServer]);

  const checkSession = useCallback(async () => {
    const nextUser = await syncAuthSession(tables);
    setUser(nextUser);
    setAuthChecked(true);
    if (nextUser) {
      await triggerSync();
      setInitialSyncDone(true);
    } else {
      setInitialSyncDone(false);
    }
  }, [tables, triggerSync]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      void checkSession();
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    void checkSession();

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [checkSession]);

  const logout = useCallback(async () => {
    await clearLocalSession(tables);
    setUser(null);
    setInitialSyncDone(false);
  }, [tables]);

  return {
    user,
    authChecked,
    isOnline,
    isSyncing,
    initialSyncDone,
    unsyncedCount,
    triggerSync,
    checkSession,
    logout,
  };
}

export type Theme = "system" | "light" | "dark";

function resolveTheme(theme: Theme, prefersDark: boolean): "light" | "dark" {
  if (theme === "system") return prefersDark ? "dark" : "light";
  return theme;
}

/**
 * Persists and applies the Bootstrap color theme (`data-bs-theme`).
 * `"system"` clears `localStorage` and follows `prefers-color-scheme`.
 */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("theme");
    return saved === "light" || saved === "dark" ? saved : "system";
  });

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.setAttribute(
        "data-bs-theme",
        resolveTheme(theme, media.matches)
      );
    };

    apply();

    if (theme === "system") {
      localStorage.removeItem("theme");
      media.addEventListener("change", apply);
      return () => media.removeEventListener("change", apply);
    }

    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  return { theme, setTheme, toggleTheme };
}

/**
 * Subscribes to the active UI locale (`"en"` default, `"es"` optional),
 * keeps `<html lang>` synchronized, and persists changes to `localStorage`.
 */
export function useLocale() {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocale,
    () => DEFAULT_LOCALE
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return { locale, setLocale };
}

/**
 * Calls `onEscape` when the Escape key is pressed while `active` is true.
 */
export function useEscapeKey(active: boolean, onEscape: () => void) {
  const onEscapeRef = useRef(onEscape);
  onEscapeRef.current = onEscape;

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onEscapeRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active]);
}

/**
 * Calls `onClickOutside` on pointerdown outside `ref` while `active` is true.
 */
export function useClickOutside(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onClickOutside: () => void
) {
  const onClickOutsideRef = useRef(onClickOutside);
  onClickOutsideRef.current = onClickOutside;

  useEffect(() => {
    if (!active) return;
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClickOutsideRef.current();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [ref, active]);
}

/**
 * Tracks the active hash route parsed from `window.location.hash`
 * and updates whenever the `hashchange` event fires.
 */
export function useHashRoute<T>(parse: (hash: string) => T): T {
  const parseRef = useRef(parse);
  parseRef.current = parse;

  const [route, setRoute] = useState<T>(() => parse(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRef.current(window.location.hash));
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return route;
}

const APP_NAME_KEY = "siloggers_app_name";

/**
 * Resolves the runtime display name from `/public/manifest.json` (`short_name` or `name`),
 * caching it in `localStorage` so offline startups keep the configured name.
 */
export function useAppName(defaultName: string): string {
  const [appName, setAppName] = useState<string>(
    () => localStorage.getItem(APP_NAME_KEY)?.trim() || defaultName
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/public/manifest.json", { redirect: "manual" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { short_name?: string; name?: string } | null) => {
        const next = (data?.short_name || data?.name)?.trim();
        if (!cancelled && next) {
          localStorage.setItem(APP_NAME_KEY, next);
          setAppName(next);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return appName;
}

/**
 * Updates `document.title` as `"{pageTitle} · {appName}"` or `"{appName}"`.
 */
export function useDocumentTitle(
  appName: string,
  pageTitle?: string | null | false
) {
  const title = pageTitle ? `${pageTitle} · ${appName}` : appName;

  useEffect(() => {
    document.title = title;
  }, [title]);
}
