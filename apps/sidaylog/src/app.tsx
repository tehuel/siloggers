import "./theme.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { useAuthSync, useTheme } from "@siloggers/core/hooks";
import { AuthGate } from "./components/AuthGate.tsx";
import { Dashboard } from "./components/Dashboard.tsx";
import { Footer } from "./components/Footer.tsx";
import { Navbar } from "./components/Navbar.tsx";
import { Toast, useToast } from "./components/Toast.tsx";
import { TrackDetail } from "./components/TrackDetail.tsx";
import { syncTables, syncWithServer } from "./db.ts";
import { useHashTrackId } from "./hooks/useHashRoute.ts";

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
  const activeTrackId = useHashTrackId();
  const { message: toastMessage, showToast, dismissToast } = useToast();

  if (!user) {
    return <AuthGate authChecked={authChecked} onRetry={() => void checkSession()} />;
  }

  return (
    <>
      <Navbar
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
        {activeTrackId ? (
          <TrackDetail trackId={activeTrackId} onToast={showToast} />
        ) : (
          <Dashboard onToast={showToast} />
        )}
      </main>
      <Footer />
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
