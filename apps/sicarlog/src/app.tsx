import "./theme.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { useAuthSync, useTheme } from "@siloggers/core/hooks";
import { AuthGate, Navbar, Toast, useToast } from "@siloggers/core/ui";
import { syncTables, syncWithServer } from "./db.ts";
import { t } from "./i18n/es.ts";

export function SicarlogApp() {
  const {
    user,
    authChecked,
    isOnline,
    isSyncing,
    unsyncedCount,
    triggerSync,
    checkSession,
    logout,
  } = useAuthSync(syncTables, syncWithServer);
  const { theme, toggleTheme } = useTheme();
  const { message: toastMessage, dismissToast } = useToast();

  if (!user) {
    return (
      <AuthGate
        appName={t("appName")}
        authChecked={authChecked}
        onRetry={() => void checkSession()}
      />
    );
  }

  return (
    <>
      <Navbar
        appName={t("appName")}
        brandHref="#stats"
        user={user}
        isOnline={isOnline}
        isSyncing={isSyncing}
        unsyncedCount={unsyncedCount}
        theme={theme}
        onTriggerSync={() => void triggerSync()}
        onToggleTheme={toggleTheme}
        onLogout={() => void logout()}
      />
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
      <Toast message={toastMessage} onDismiss={dismissToast} />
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
