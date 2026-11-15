import "./theme.css";
import React, { useCallback, useEffect, useState } from "react";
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

export function SicarlogApp() {
  const [user, setUser] = useState<string | null>(() => getCachedUser());
  const [authChecked, setAuthChecked] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);

  const unsyncedCount = useLiveQuery(async () => {
    const [v, r, e] = await Promise.all([
      localDb.vehicles.where("synced").equals(0).count(),
      localDb.refills.where("synced").equals(0).count(),
      localDb.expenses.where("synced").equals(0).count(),
    ]);
    return v + r + e;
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
          <span className="navbar-brand fw-semibold d-flex align-items-center gap-2">
            <img src="/icon.svg" alt="" width={24} height={24} className="rounded-2" />
            {t("appName")}
          </span>
          <div className="d-flex align-items-center gap-3">
            <small
              role="button"
              className="text-body-secondary"
              onClick={() => void triggerSync()}
            >
              {isSyncing && t("syncing")}
              {!isSyncing && !isOnline && t("offline", unsyncedCount)}
              {!isSyncing && isOnline && unsyncedCount > 0 && t("unsynced", unsyncedCount)}
              {!isSyncing && isOnline && unsyncedCount === 0 && t("synced")}
            </small>
            <span className="small text-body-secondary">{user}</span>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => void handleLogout()}
            >
              {t("logout")}
            </button>
          </div>
        </div>
      </nav>
      <main className="container py-4 flex-grow-1">
        <div className="card border-0 bg-body rounded-3 p-4">
          <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
            <h1 className="h5 mb-0">{t("authenticatedHeading", user)}</h1>
            <span className="badge bg-primary-subtle text-primary-emphasis border border-primary-subtle">
              {t("appTagline")}
            </span>
          </div>
          <p className="text-body-secondary mb-3">{t("authenticatedBody")}</p>
          <div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={isSyncing}
              onClick={() => void triggerSync()}
            >
              {isSyncing ? t("syncing") : t("syncNow")}
            </button>
          </div>
        </div>
      </main>
    </>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(<SicarlogApp />);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
