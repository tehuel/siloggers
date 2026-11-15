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
import { AuthGate } from "./components/AuthGate.tsx";
import { Dashboard } from "./components/Dashboard.tsx";
import { Footer } from "./components/Footer.tsx";
import { Navbar } from "./components/Navbar.tsx";
import { Toast, useToast } from "./components/Toast.tsx";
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
  const { message: toastMessage, showToast, dismissToast } = useToast();

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      setActiveTrackId(parseHashTrackId(window.location.hash));
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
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
        onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
        onLogout={() => void handleLogout()}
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
