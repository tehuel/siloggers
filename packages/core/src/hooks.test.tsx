import { afterEach, describe, expect, test } from "bun:test";
import { act, renderHook, waitFor } from "@testing-library/react";
import Dexie, { type Table } from "dexie";
import { useRef } from "react";
import {
  useAppName,
  useAuthSync,
  useClickOutside,
  useDocumentTitle,
  useEscapeKey,
  useHashRoute,
  useLocale,
  useTheme,
} from "./hooks.ts";
import { DEFAULT_LOCALE, setLocale } from "./i18n.ts";

interface TestItem {
  id: string;
  synced: 0 | 1;
  updated_at: number;
}

class TestDb extends Dexie {
  items!: Table<TestItem, string>;
  constructor(name: string) {
    super(name);
    this.version(1).stores({ items: "id, synced, updated_at" });
  }
}

const originalFetch = globalThis.fetch;
const originalMatchMedia = window.matchMedia;

afterEach(() => {
  globalThis.fetch = originalFetch;
  window.matchMedia = originalMatchMedia;
  setLocale(DEFAULT_LOCALE);
  document.documentElement.removeAttribute("data-bs-theme");
  document.documentElement.lang = "";
  document.title = "";
});

describe("@siloggers/core hooks", () => {
  test("useTheme follows system preference, persists explicit theme, and toggles", () => {
    let matches = false;
    const listeners = new Set<() => void>();
    window.matchMedia = ((query: string) => ({
      get matches() {
        return matches;
      },
      media: query,
      onchange: null,
      addEventListener: (_: string, cb: () => void) => listeners.add(cb),
      removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true,
    })) as unknown as typeof window.matchMedia;

    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("system");
    expect(document.documentElement.getAttribute("data-bs-theme")).toBe("light");
    expect(localStorage.getItem("theme")).toBeNull();

    // System preference flips to dark
    act(() => {
      matches = true;
      for (const cb of listeners) cb();
    });
    expect(document.documentElement.getAttribute("data-bs-theme")).toBe("dark");

    // Explicit theme persists to localStorage
    act(() => result.current.setTheme("light"));
    expect(result.current.theme).toBe("light");
    expect(localStorage.getItem("theme")).toBe("light");
    expect(document.documentElement.getAttribute("data-bs-theme")).toBe("light");

    // Toggle switches light <-> dark
    act(() => result.current.toggleTheme());
    expect(result.current.theme).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(document.documentElement.getAttribute("data-bs-theme")).toBe("dark");

    act(() => result.current.toggleTheme());
    expect(result.current.theme).toBe("light");

    // Back to system clears localStorage
    act(() => result.current.setTheme("system"));
    expect(localStorage.getItem("theme")).toBeNull();
  });

  test("useTheme initializes from saved localStorage value", () => {
    localStorage.setItem("theme", "dark");
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.getAttribute("data-bs-theme")).toBe("dark");
  });

  test("useLocale syncs document lang and reacts to setLocale", () => {
    const { result, unmount } = renderHook(() => useLocale());
    expect(result.current.locale).toBe("en");
    expect(document.documentElement.lang).toBe("en");

    act(() => result.current.setLocale("es"));
    expect(result.current.locale).toBe("es");
    expect(document.documentElement.lang).toBe("es");
    unmount();
  });

  test("useEscapeKey calls callback only when active and Escape is pressed", () => {
    let calls = 0;
    const { rerender, unmount } = renderHook(
      ({ active }: { active: boolean }) => useEscapeKey(active, () => { calls++; }),
      { initialProps: { active: false } }
    );

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(calls).toBe(0);

    rerender({ active: true });
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(calls).toBe(0);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(calls).toBe(1);

    unmount();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(calls).toBe(1);
  });

  test("useClickOutside fires only on pointerdown outside ref while active", () => {
    const inside = document.createElement("div");
    const child = document.createElement("span");
    inside.appendChild(child);
    const outside = document.createElement("button");
    document.body.append(inside, outside);

    let calls = 0;
    const { rerender } = renderHook(
      ({ active }: { active: boolean }) => {
        const ref = useRef<HTMLElement | null>(inside);
        useClickOutside(ref, active, () => { calls++; });
      },
      { initialProps: { active: false } }
    );

    outside.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(calls).toBe(0);

    rerender({ active: true });
    child.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(calls).toBe(0);

    outside.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(calls).toBe(1);

    inside.remove();
    outside.remove();
  });

  test("useHashRoute parses initial hash and updates on hashchange", () => {
    window.location.hash = "#/start";
    const { result } = renderHook(() =>
      useHashRoute((hash) => hash.replace(/^#\/?/, "") || "home")
    );
    expect(result.current).toBe("start");

    act(() => {
      window.location.hash = "#/settings";
      window.dispatchEvent(new Event("hashchange"));
    });
    expect(result.current).toBe("settings");
  });

  test("useAppName uses cache/default and updates from /public/manifest.json", async () => {
    const requestedUrls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      requestedUrls.push(String(input));
      return new Response(JSON.stringify({ short_name: "Custom App", name: "Full Name" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;

    const { result } = renderHook(() => useAppName("Fallback"));
    expect(result.current).toBe("Fallback");

    await waitFor(() => {
      expect(result.current).toBe("Custom App");
    });
    expect(requestedUrls).toEqual(["/public/manifest.json"]);
    expect(localStorage.getItem("siloggers_app_name")).toBe("Custom App");

    // When fetch fails, keeps cached value
    globalThis.fetch = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;

    const { result: cached } = renderHook(() => useAppName("Fallback"));
    expect(cached.current).toBe("Custom App");
  });

  test("useDocumentTitle formats pageTitle and appName", () => {
    const { rerender } = renderHook(
      ({ pageTitle }: { pageTitle?: string | null | false }) =>
        useDocumentTitle("Sicarlog", pageTitle),
      { initialProps: { pageTitle: "Stats" as string | null | false } }
    );
    expect(document.title).toBe("Stats · Sicarlog");

    rerender({ pageTitle: null });
    expect(document.title).toBe("Sicarlog");

    rerender({ pageTitle: false });
    expect(document.title).toBe("Sicarlog");
  });

  test("useAuthSync verifies session, tracks unsyncedCount, handles online/offline, and logs out", async () => {
    const db = new TestDb(`auth-sync-${crypto.randomUUID()}`);
    await db.items.bulkPut([
      { id: "1", synced: 0, updated_at: 1 },
      { id: "2", synced: 1, updated_at: 2 },
    ]);

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/me")) {
        return new Response(JSON.stringify({ user: "alice" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(null, { status: 404 });
    }) as unknown as typeof fetch;

    let syncCalls = 0;
    const tables = [db.items] as const;
    const syncWithServer = async () => {
      syncCalls++;
      return true;
    };

    const { result } = renderHook(() => useAuthSync(tables, syncWithServer));

    await waitFor(() => {
      expect(result.current.authChecked).toBe(true);
      expect(result.current.user).toBe("alice");
      expect(result.current.unsyncedCount).toBe(1);
      expect(result.current.isSyncing).toBe(false);
      expect(result.current.initialSyncDone).toBe(true);
    });
    expect(syncCalls).toBeGreaterThanOrEqual(1);

    // Offline / online events
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    expect(result.current.isOnline).toBe(false);

    const prevSyncCalls = syncCalls;
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    expect(result.current.isOnline).toBe(true);
    await waitFor(() => {
      expect(syncCalls).toBeGreaterThan(prevSyncCalls);
      expect(result.current.isSyncing).toBe(false);
    });

    // Logout clears local Dexie table and user state
    await act(async () => {
      await result.current.logout();
    });
    expect(result.current.user).toBeNull();
    expect(result.current.initialSyncDone).toBe(false);
    expect(await db.items.count()).toBe(0);

    await db.delete();
  });

  test("useAuthSync keeps initialSyncDone false until the first sync finishes", async () => {
    const db = new TestDb(`auth-sync-initial-${crypto.randomUUID()}`);

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/me")) {
        return new Response(JSON.stringify({ user: "alice" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(null, { status: 404 });
    }) as unknown as typeof fetch;

    let resolveSync!: (value: boolean) => void;
    const tables = [db.items] as const;
    const syncWithServer = () =>
      new Promise<boolean>((resolve) => {
        resolveSync = resolve;
      });

    const { result } = renderHook(() => useAuthSync(tables, syncWithServer));

    await waitFor(() => {
      expect(result.current.authChecked).toBe(true);
      expect(result.current.user).toBe("alice");
      expect(result.current.isSyncing).toBe(true);
    });
    expect(result.current.initialSyncDone).toBe(false);

    await act(async () => {
      resolveSync(true);
    });

    await waitFor(() => {
      expect(result.current.isSyncing).toBe(false);
      expect(result.current.initialSyncDone).toBe(true);
    });

    await db.delete();
  });
});
