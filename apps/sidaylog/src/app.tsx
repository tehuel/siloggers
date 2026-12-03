import "./theme.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { useAuthSync, useTheme } from "@siloggers/core/hooks";
import { AuthGate, Footer, Icon, Navbar, Toast, useToast } from "@siloggers/core/ui";
import { AddWebhookPage } from "./pages/AddWebhookPage.tsx";
import { Dashboard } from "./pages/Dashboard.tsx";
import { ImportEntriesPage } from "./pages/ImportEntriesPage.tsx";
import { LogEntryPage } from "./pages/LogEntryPage.tsx";
import { TrackDetail } from "./pages/TrackDetail.tsx";
import { TrackFormPage } from "./pages/TrackFormPage.tsx";
import { exportAllData, syncTables, syncWithServer } from "./db.ts";
import { useHashRoute } from "./hooks/useHashRoute.ts";
import { t } from "./i18n/es.ts";

export function SidaylogApp() {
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
  const route = useHashRoute();
  const { message: toastMessage, showToast, dismissToast } = useToast();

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
        <div
          key={
            "trackId" in route ? `${route.page}:${route.trackId}` : route.page
          }
          className="page-transition"
        >
          {route.page === "new-track" ? (
            <TrackFormPage onToast={showToast} />
          ) : route.page === "import" ? (
            <ImportEntriesPage onToast={showToast} />
          ) : route.page === "edit-track" ? (
            <TrackFormPage trackId={route.trackId} onToast={showToast} />
          ) : route.page === "new-entry" ? (
            <LogEntryPage trackId={route.trackId} onToast={showToast} />
          ) : route.page === "new-webhook" ? (
            <AddWebhookPage trackId={route.trackId} onToast={showToast} />
          ) : route.page === "track" ? (
            <TrackDetail trackId={route.trackId} onToast={showToast} />
          ) : (
            <Dashboard onToast={showToast} />
          )}
        </div>
      </main>
      <Footer
        appName={t("appName")}
        exportPrefix="sidaylog"
        onExport={exportAllData}
      >
        <a
          href="#/tracks/import"
          className="btn btn-link btn-sm text-body-secondary text-decoration-none p-0 d-inline-flex align-items-center gap-1"
        >
          <Icon name="upload" />
          <span>{t("importCsv")}</span>
        </a>
      </Footer>
      <Toast message={toastMessage} onDismiss={dismissToast} />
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
