import "./theme.css";
import { createRoot } from "react-dom/client";
import { useLiveQuery } from "dexie-react-hooks";
import {
  useAppName,
  useAuthSync,
  useDocumentTitle,
  useLocale,
  useTheme,
} from "@siloggers/core/hooks";
import {
  AuthGate,
  Icon,
  Navbar,
  SettingsPage,
  Toast,
  useToast,
} from "@siloggers/core/ui";
import { AddSharePage } from "./pages/AddSharePage.tsx";
import { AddWebhookPage } from "./pages/AddWebhookPage.tsx";
import { Dashboard } from "./pages/Dashboard.tsx";
import { ImportEntriesPage } from "./pages/ImportEntriesPage.tsx";
import { LogEntryPage } from "./pages/LogEntryPage.tsx";
import { TrackDetail } from "./pages/TrackDetail.tsx";
import { TrackFormPage } from "./pages/TrackFormPage.tsx";
import { TrackIntegrationsPage } from "./pages/TrackIntegrationsPage.tsx";
import { exportAllData, localDb, syncTables, syncWithServer } from "./db.ts";
import { useHashRoute } from "./hooks/useHashRoute.ts";
import { t } from "./i18n/index.ts";

export function SidaylogApp() {
  const {
    user,
    authChecked,
    isOnline,
    isSyncing,
    initialSyncDone,
    unsyncedCount,
    triggerSync,
    checkSession,
    logout,
  } = useAuthSync(syncTables, syncWithServer);
  const { theme, setTheme } = useTheme();
  useLocale();
  const appName = useAppName(t("appName"));
  const route = useHashRoute();
  const { message: toastMessage, showToast, dismissToast } = useToast();

  const routeTrackId = "trackId" in route ? route.trackId : null;
  const activeTrack = useLiveQuery(
    async () => (routeTrackId ? localDb.tracks.get(routeTrackId) : undefined),
    [routeTrackId]
  );

  const pageTitle = (() => {
    if (!user) return undefined;
    const withTrack = (prefix: string) =>
      activeTrack ? `${prefix} ${activeTrack.name}` : prefix;
    switch (route.page) {
      case "dashboard":
        return undefined;
      case "new-track":
        return t("createTrackTitle");
      case "import":
        return t("importCsv");
      case "settings":
        return t("settings");
      case "track":
        return activeTrack?.name;
      case "edit-track":
        return withTrack(t("editTrack"));
      case "new-entry":
        return withTrack(t("logEntryTitle"));
      case "track-integrations":
        return withTrack(t("integrations"));
      case "new-webhook":
        return withTrack(t("webhook"));
      case "new-share":
        return withTrack(t("newShare"));
    }
  })();
  useDocumentTitle(appName, pageTitle);

  if (!user) {
    return (
      <AuthGate
        appName={appName}
        authChecked={authChecked}
        onRetry={() => void checkSession()}
      />
    );
  }

  const renderPage = () => {
    switch (route.page) {
      case "new-track":
        return <TrackFormPage onToast={showToast} />;
      case "import":
        return <ImportEntriesPage onToast={showToast} />;
      case "settings":
        return (
          <SettingsPage
            appName={appName}
            user={user}
            isOnline={isOnline}
            isSyncing={isSyncing}
            unsyncedCount={unsyncedCount}
            theme={theme}
            exportPrefix="sidaylog"
            onTriggerSync={() => void triggerSync()}
            onChangeTheme={setTheme}
            onExport={exportAllData}
            onLogout={() => void logout()}
            dataActions={
              <a
                href="#/tracks/import"
                className="list-group-item list-group-item-action border-0 p-3 d-flex justify-content-between align-items-center gap-3 text-decoration-none"
              >
                <span className="d-inline-flex align-items-center gap-2">
                  <Icon name="upload" className="text-body-secondary" />
                  <span>{t("importCsv")}</span>
                </span>
                <Icon
                  name="chevron-right"
                  className="text-body-secondary small"
                />
              </a>
            }
          />
        );
      case "edit-track":
        return <TrackFormPage trackId={route.trackId} onToast={showToast} />;
      case "new-entry":
        return <LogEntryPage trackId={route.trackId} onToast={showToast} />;
      case "track-integrations":
        return (
          <TrackIntegrationsPage trackId={route.trackId} onToast={showToast} />
        );
      case "new-webhook":
        return <AddWebhookPage trackId={route.trackId} onToast={showToast} />;
      case "new-share":
        return <AddSharePage trackId={route.trackId} onToast={showToast} />;
      case "track":
        return <TrackDetail trackId={route.trackId} onToast={showToast} />;
      case "dashboard":
        return (
          <Dashboard initialSyncDone={initialSyncDone} onToast={showToast} />
        );
    }
  };

  return (
    <>
      <Navbar
        appName={appName}
        isOnline={isOnline}
        isSyncing={isSyncing}
        unsyncedCount={unsyncedCount}
        onTriggerSync={() => void triggerSync()}
      />
      <main className="container py-4 flex-grow-1">
        <div
          key={
            "trackId" in route ? `${route.page}:${route.trackId}` : route.page
          }
          className="page-transition"
        >
          {renderPage()}
        </div>
      </main>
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
