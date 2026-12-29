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
  EmptyState,
  Icon,
  Navbar,
  SettingsPage,
  Toast,
  useToast,
} from "@siloggers/core/ui";
import {
  exportAllData,
  localDb,
  syncTables,
  syncWithServer,
} from "./db.ts";
import { VehicleDropdown } from "./components/VehicleDropdown.tsx";
import { useActiveVehicle } from "./hooks/useActiveVehicle.ts";
import { useHashRoute } from "./hooks/useHashRoute.ts";
import { t } from "./i18n/index.ts";
import { AddExpensePage } from "./pages/AddExpensePage.tsx";
import { AddFuelPage } from "./pages/AddFuelPage.tsx";
import { AddReminderPage } from "./pages/AddReminderPage.tsx";
import { AddVehiclePage } from "./pages/AddVehiclePage.tsx";
import { AddWebhookPage } from "./pages/AddWebhookPage.tsx";
import { ExpenseListPage } from "./pages/ExpenseListPage.tsx";
import { FuelListPage } from "./pages/FuelListPage.tsx";
import { ImportDataPage } from "./pages/ImportDataPage.tsx";
import { ReminderListPage } from "./pages/ReminderListPage.tsx";
import { StatsPage } from "./pages/StatsPage.tsx";
import { VehicleIntegrationsPage } from "./pages/VehicleIntegrationsPage.tsx";
import { VehicleListPage } from "./pages/VehicleListPage.tsx";

export function SicarlogApp() {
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
  const { page, editId } = useHashRoute();
  const { message: toastMessage, showToast, dismissToast } = useToast();

  const vehicles = useLiveQuery(async () => {
    const rows = await localDb.vehicles.where("deleted").equals(0).toArray();
    rows.sort((a, b) => a.name.localeCompare(b.name));
    return rows;
  }, []);

  const vehicleList = vehicles ?? [];
  const showNoVehicles =
    vehicles !== undefined && vehicleList.length === 0 && initialSyncDone;
  const { activeVehicleId, activeVehicle, selectVehicle } =
    useActiveVehicle(vehicleList);

  const editingVehicle = editId
    ? vehicleList.find((v) => v.id === editId)
    : undefined;

  const pageTitle = (() => {
    if (!user) return undefined;
    switch (page) {
      case "stats":
        return activeVehicle?.name;
      case "fuel":
        return t("fuelHeading");
      case "add-fuel":
        return editId ? t("editFuelTitle") : t("newFuelTitle");
      case "add-webhook":
        return t("newWebhook");
      case "expenses":
        return t("expensesHeading");
      case "add-expense":
        return editId ? t("editExpenseTitle") : t("newExpenseTitle");
      case "reminders":
        return t("remindersHeading");
      case "add-reminder":
        return editId ? t("editReminderTitle") : t("newReminderTitle");
      case "vehicles":
        return t("vehiclesHeading");
      case "add-vehicle":
        return editId ? t("editVehicleTitle") : t("newVehicleTitle");
      case "vehicle-integrations":
        return t("integrations");
      case "import":
        return t("importCsv");
      case "settings":
        return t("settings");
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
    switch (page) {
      case "vehicles":
        return vehicleList.length > 0 || showNoVehicles ? (
          <VehicleListPage
            vehicles={vehicleList}
            activeVehicleId={activeVehicleId}
            onSelectVehicle={selectVehicle}
            onToast={showToast}
          />
        ) : null;
      case "vehicle-integrations":
        return (
          <VehicleIntegrationsPage
            vehicle={editingVehicle}
            onToast={showToast}
          />
        );
      case "add-vehicle":
        return (
          <AddVehiclePage
            key={editingVehicle?.id ?? "new-vehicle"}
            initialVehicle={editingVehicle}
            onSelectVehicle={selectVehicle}
            onToast={showToast}
          />
        );
      case "import":
        return (
          <ImportDataPage
            vehicles={vehicleList}
            activeVehicleId={activeVehicleId}
            onSelectVehicle={selectVehicle}
            onToast={showToast}
          />
        );
      case "settings":
        return (
          <SettingsPage
            appName={appName}
            user={user}
            isOnline={isOnline}
            isSyncing={isSyncing}
            unsyncedCount={unsyncedCount}
            theme={theme}
            exportPrefix="sicarlog"
            onTriggerSync={() => void triggerSync()}
            onChangeTheme={setTheme}
            onExport={exportAllData}
            onLogout={() => void logout()}
            dataActions={
              <a
                href="#/import"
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
    }

    if (!activeVehicle) {
      return showNoVehicles ? (
        <EmptyState
          title={t("noVehiclesTitle")}
          description={t("noVehiclesBody")}
          action={
            <a
              href="#/vehicles/new"
              className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
            >
              <Icon name="plus-lg" />
              <span>{t("addVehicleAction")}</span>
            </a>
          }
        />
      ) : null;
    }

    switch (page) {
      case "fuel":
        return (
          <FuelListPage
            key={activeVehicle.id}
            vehicle={activeVehicle}
            onToast={showToast}
          />
        );
      case "add-fuel":
        return (
          <AddFuelPage
            key={`${activeVehicle.id}:${editId ?? "new"}`}
            vehicle={activeVehicle}
            editId={editId}
            onToast={showToast}
          />
        );
      case "expenses":
        return (
          <ExpenseListPage
            key={activeVehicle.id}
            vehicle={activeVehicle}
            onToast={showToast}
          />
        );
      case "add-expense":
        return (
          <AddExpensePage
            key={`${activeVehicle.id}:${editId ?? "new"}`}
            vehicle={activeVehicle}
            editId={editId}
            onToast={showToast}
          />
        );
      case "reminders":
        return (
          <ReminderListPage
            key={activeVehicle.id}
            vehicle={activeVehicle}
            onToast={showToast}
          />
        );
      case "add-reminder":
        return (
          <AddReminderPage
            key={`${activeVehicle.id}:${editId ?? "new"}`}
            vehicle={activeVehicle}
            editId={editId}
            onToast={showToast}
          />
        );
      case "add-webhook":
        return (
          <AddWebhookPage
            vehicle={editingVehicle ?? activeVehicle}
            onToast={showToast}
          />
        );
      case "stats":
        return <StatsPage vehicle={activeVehicle} onToast={showToast} />;
    }
  };

  return (
    <>
      <Navbar
        appName={appName}
        brandHref="#/"
        isOnline={isOnline}
        isSyncing={isSyncing}
        unsyncedCount={unsyncedCount}
        onTriggerSync={() => void triggerSync()}
      >
        <VehicleDropdown
          vehicles={vehicleList}
          activeVehicle={activeVehicle}
          onSelect={selectVehicle}
        />
      </Navbar>
      <main className="container py-4 flex-grow-1">
        <div key={`${page}:${editId ?? ""}`} className="page-transition">
          {renderPage()}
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
