import "./theme.css";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useLiveQuery } from "dexie-react-hooks";
import { getCachedUser } from "@siloggers/core/sync";
import {
  clearSession,
  localDb,
  refreshAuthSession,
  syncWithServer,
} from "./db.ts";
import { t } from "./i18n/es.ts";
import { Dashboard } from "./components/Dashboard.tsx";
import { Icon } from "./components/Icon.tsx";
import { TrackDetail } from "./components/TrackDetail.tsx";

function parseHashTrackId(hash: string): string | null {
  const match = /^#\/track\/(.+)$/.exec(hash);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export function SidaylogApp() {
  const [user, setUser] = useState<string | null>(() => getCachedUser());
  const [authChecked, setAuthChecked] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    localStorage.getItem("theme") === "light" ? "light" : "dark"
  );
  const [activeTrackId, setActiveTrackId] = useState<string | null>(() =>
    parseHashTrackId(window.location.hash)
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    const onHashChange = () => {
      setActiveTrackId(parseHashTrackId(window.location.hash));
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  const unsyncedCount = useLiveQuery(async () => {
    const [tr, en] = await Promise.all([
      localDb.tracks.where("synced").equals(0).count(),
      localDb.entries.where("synced").equals(0).count(),
    ]);
    return tr + en;
  }, [], 0);

  const triggerSync = useCallback(async () => {
    setIsSyncing(true);
    await syncWithServer();
    setIsSyncing(false);
  }, []);

  const checkSession = useCallback(async () => {
    const nextUser = await refreshAuthSession();
    setUser(nextUser);
    setAuthChecked(true);
    if (nextUser) {
      void triggerSync();
    }
  }, [triggerSync]);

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

  const handleLogout = async () => {
    await clearSession();
    setUser(null);
  };

  if (!user) {
    return (
      <main className="container py-5 flex-grow-1 d-flex align-items-center justify-content-center">
        <div className="card border-0 bg-body rounded-3 p-4" style={{ maxWidth: "24rem", width: "100%" }}>
          <div className="d-flex align-items-center gap-2 mb-2">
            <img src="/icon.svg" alt="" width={28} height={28} className="rounded-2" />
            <h1 className="h5 mb-0">{t("appName")}</h1>
          </div>
          {authChecked ? (
            <>
              <h2 className="h6 text-body-secondary mb-2">{t("authRequiredTitle")}</h2>
              <p className="small text-body-secondary mb-3">{t("authRequiredBody")}</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => void checkSession()}
              >
                {t("retryAuth")}
              </button>
            </>
          ) : (
            <p className="small text-body-secondary mb-0">{t("syncing")}</p>
          )}
        </div>
      </main>
    );
  }

  return (
    <>
      <nav className="navbar navbar-expand bg-body border-0 app-navbar">
        <div className="container">
          <a
            href="#/"
            className="navbar-brand fw-semibold d-flex align-items-center gap-2 text-decoration-none"
          >
            <img src="/icon.svg" alt="" width={24} height={24} className="rounded-2" />
            {t("appName")}
          </a>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-sm btn-link text-decoration-none text-body-secondary px-2"
              title={t("syncNow")}
              onClick={() => void triggerSync()}
            >
              <small>
                {isSyncing && t("syncing")}
                {!isSyncing && !isOnline && t("offline", unsyncedCount)}
                {!isSyncing && isOnline && unsyncedCount > 0 && t("unsynced", unsyncedCount)}
                {!isSyncing && isOnline && unsyncedCount === 0 && t("synced")}
              </small>
            </button>

            <div className="dropdown" ref={menuRef}>
              <button
                type="button"
                className="btn btn-sm btn-link text-decoration-none text-body-secondary dropdown-toggle d-flex align-items-center gap-2 px-2"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                <Icon name="person-circle" />
                <span>{user}</span>
              </button>

              {menuOpen && (
                <ul className="dropdown-menu dropdown-menu-end show shadow-sm border mt-2">
                  <li>
                    <button
                      type="button"
                      className="dropdown-item text-body-secondary d-flex align-items-center gap-2"
                      onClick={() => {
                        setTheme((prev) => (prev === "dark" ? "light" : "dark"));
                        setMenuOpen(false);
                      }}
                    >
                      <Icon name="circle-half" />
                      <span>
                        {theme === "dark" ? t("switchToLight") : t("switchToDark")}
                      </span>
                    </button>
                  </li>
                  <li>
                    <hr className="dropdown-divider" />
                  </li>
                  <li>
                    <button
                      type="button"
                      className="dropdown-item text-body-secondary d-flex align-items-center gap-2"
                      onClick={() => {
                        setMenuOpen(false);
                        void handleLogout();
                      }}
                    >
                      <Icon name="box-arrow-right" />
                      <span>{t("logout")}</span>
                    </button>
                  </li>
                </ul>
              )}
            </div>
          </div>
        </div>
      </nav>
      <main className="container py-4 flex-grow-1">
        {activeTrackId ? (
          <TrackDetail trackId={activeTrackId} onToast={showToast} />
        ) : (
          <Dashboard onToast={showToast} />
        )}
      </main>
      {toastMessage && (
        <div
          className="toast-container position-fixed bottom-0 end-0 p-3"
          style={{ zIndex: 1080 }}
        >
          <div className="toast show align-items-center text-bg-success border-0" role="status">
            <div className="d-flex">
              <div className="toast-body">{toastMessage}</div>
              <button
                type="button"
                className="btn-close btn-close-white me-2 m-auto"
                aria-label={t("close")}
                onClick={() => setToastMessage(null)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(<SidaylogApp />);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
