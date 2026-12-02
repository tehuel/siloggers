import "./theme.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { useAuthSync, useTheme } from "@siloggers/core/hooks";
import { AuthGate, Footer, Navbar, Toast, useToast } from "@siloggers/core/ui";
import { Dashboard } from "./components/Dashboard.tsx";
import { TrackDetail } from "./components/TrackDetail.tsx";
import { TrackWebhooks } from "./components/TrackWebhooks.tsx";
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
        {route.page === "webhooks" ? (
          <TrackWebhooks trackId={route.trackId} onToast={showToast} />
        ) : route.page === "track" ? (
          <TrackDetail trackId={route.trackId} onToast={showToast} />
        ) : (
          <Dashboard onToast={showToast} />
        )}
      </main>
      <Footer
        appName={t("appName")}
        exportPrefix="sidaylog"
        onExport={exportAllData}
      />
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
