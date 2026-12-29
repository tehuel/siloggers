import "./theme.css";
import { useMemo, useState } from "react";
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
  ConfirmModal,
  EmptyState,
  Icon,
  Navbar,
  SettingsPage,
  Toast,
  useToast,
} from "@siloggers/core/ui";
import {
  completeReminder,
  deleteExpense,
  deleteRefill,
  deleteReminder,
  deleteVehicle,
  exportAllData,
  localDb,
  saveExpense,
  saveRefill,
  saveReminder,
  saveVehicle,
  syncTables,
  syncWithServer,
  type ExpenseRecord,
  type RefillRecord,
  type ReminderRecord,
  type SaveExpenseInput,
  type SaveRefillInput,
  type SaveReminderInput,
  type SaveVehicleInput,
  type VehicleRecord,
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
import { getCurrentOdometer, isRecurringReminder } from "./reminders.ts";

type ConfirmDeleteTarget =
  | { type: "vehicle"; vehicle: VehicleRecord }
  | { type: "refill"; refill: RefillRecord }
  | { type: "expense"; expense: ExpenseRecord }
  | { type: "reminder"; reminder: ReminderRecord }
  | null;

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
  const [confirmTarget, setConfirmTarget] =
    useState<ConfirmDeleteTarget>(null);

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

  const sharedVehicleIds = useLiveQuery(
    async () => {
      const members = await localDb.vehicle_members
        .where("deleted")
        .equals(0)
        .toArray();
      return new Set(members.map((m) => m.vehicle_id));
    },
    [],
    new Set<string>()
  );
  const isActiveVehicleShared = activeVehicleId
    ? sharedVehicleIds.has(activeVehicleId)
    : false;

  const fuelLogs = useLiveQuery(
    async () => {
      if (!activeVehicleId) return [] as RefillRecord[];
      const rows = await localDb.refills
        .where("vehicle_id")
        .equals(activeVehicleId)
        .filter((r) => r.deleted === 0)
        .toArray();
      rows.sort(
        (a, b) => b.odometer - a.odometer || b.date.localeCompare(a.date)
      );
      return rows;
    },
    [activeVehicleId],
    [] as RefillRecord[]
  );

  const expenses = useLiveQuery(
    async () => {
      if (!activeVehicleId) return [] as ExpenseRecord[];
      const rows = await localDb.expenses
        .where("vehicle_id")
        .equals(activeVehicleId)
        .filter((e) => e.deleted === 0)
        .toArray();
      rows.sort((a, b) => b.date.localeCompare(a.date));
      return rows;
    },
    [activeVehicleId],
    [] as ExpenseRecord[]
  );

  const reminders = useLiveQuery(
    async () => {
      if (!activeVehicleId) return [] as ReminderRecord[];
      return localDb.reminders
        .where("vehicle_id")
        .equals(activeVehicleId)
        .filter((r) => r.deleted === 0)
        .toArray();
    },
    [activeVehicleId],
    [] as ReminderRecord[]
  );

  const currentOdometer = useMemo(
    () => getCurrentOdometer(fuelLogs, expenses),
    [fuelLogs, expenses]
  );

  const editingVehicle = editId
    ? vehicleList.find((v) => v.id === editId)
    : undefined;
  const editingFuelLog = editId
    ? fuelLogs.find((l) => l.id === editId)
    : undefined;
  const editingExpense = editId
    ? expenses.find((e) => e.id === editId)
    : undefined;
  const editingReminder = editId
    ? reminders.find((r) => r.id === editId)
    : undefined;

  const handleSaveVehicle = async (input: SaveVehicleInput, id?: string) => {
    const saved = await saveVehicle(input, id);
    selectVehicle(saved.id);
    showToast(t("vehicleSavedToast"));
    window.location.hash = id ? "#/vehicles" : "#/";
  };

  const handleSaveRefill = async (input: SaveRefillInput, id?: string) => {
    await saveRefill(input, id);
    showToast(t("refillSavedToast"));
    window.location.hash = "#/fuel";
  };

  const handleSaveExpense = async (input: SaveExpenseInput, id?: string) => {
    await saveExpense(input, id);
    showToast(t("expenseSavedToast"));
    window.location.hash = "#/expenses";
  };

  const handleSaveReminder = async (input: SaveReminderInput, id?: string) => {
    await saveReminder(input, id);
    showToast(t("reminderSavedToast"));
    window.location.hash = "#/reminders";
  };

  const handleCompleteReminder = async (reminder: ReminderRecord) => {
    const recurring = isRecurringReminder(reminder);
    await completeReminder(reminder, currentOdometer);
    showToast(
      recurring ? t("reminderRescheduledToast") : t("reminderCompletedToast")
    );
  };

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
            sharedVehicleIds={sharedVehicleIds}
            onSelectVehicle={selectVehicle}
            onRemoveVehicle={(vehicle) =>
              setConfirmTarget({ type: "vehicle", vehicle })
            }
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
            onSaveVehicle={handleSaveVehicle}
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
            fuelLogs={fuelLogs}
            isShared={isActiveVehicleShared}
            onRemoveRefill={(refill) =>
              setConfirmTarget({ type: "refill", refill })
            }
          />
        );
      case "add-fuel":
        return (
          <AddFuelPage
            key={editingFuelLog?.id ?? "new-fuel"}
            vehicle={activeVehicle}
            initialLog={editingFuelLog}
            onSaveRefill={handleSaveRefill}
          />
        );
      case "expenses":
        return (
          <ExpenseListPage
            key={activeVehicle.id}
            vehicle={activeVehicle}
            expenses={expenses}
            isShared={isActiveVehicleShared}
            onRemoveExpense={(expense) =>
              setConfirmTarget({ type: "expense", expense })
            }
          />
        );
      case "add-expense":
        return (
          <AddExpensePage
            key={editingExpense?.id ?? "new-expense"}
            vehicle={activeVehicle}
            initialExpense={editingExpense}
            onSaveExpense={handleSaveExpense}
          />
        );
      case "reminders":
        return (
          <ReminderListPage
            key={activeVehicle.id}
            vehicle={activeVehicle}
            reminders={reminders}
            currentOdometer={currentOdometer}
            isShared={isActiveVehicleShared}
            onCompleteReminder={(reminder) =>
              void handleCompleteReminder(reminder)
            }
            onRemoveReminder={(reminder) =>
              setConfirmTarget({ type: "reminder", reminder })
            }
          />
        );
      case "add-reminder":
        return (
          <AddReminderPage
            key={editingReminder?.id ?? "new-reminder"}
            vehicle={activeVehicle}
            currentOdometer={currentOdometer}
            initialReminder={editingReminder}
            onSaveReminder={handleSaveReminder}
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
        return (
          <StatsPage
            vehicle={activeVehicle}
            fuelLogs={fuelLogs}
            expenses={expenses}
            reminders={reminders}
            currentOdometer={currentOdometer}
            onCompleteReminder={(reminder) =>
              void handleCompleteReminder(reminder)
            }
          />
        );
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
      <ConfirmModal
        open={confirmTarget !== null}
        question={
          confirmTarget?.type === "vehicle"
            ? t("confirmDeleteVehicle", confirmTarget.vehicle.name)
            : confirmTarget?.type === "refill"
              ? t("confirmDeleteRefill")
              : confirmTarget?.type === "reminder"
                ? t("confirmDeleteReminder")
                : t("confirmDeleteExpense")
        }
        onClose={() => setConfirmTarget(null)}
        onConfirm={async () => {
          if (!confirmTarget) return;
          if (confirmTarget.type === "vehicle") {
            await deleteVehicle(confirmTarget.vehicle.id);
            showToast(t("vehicleDeletedToast"));
          } else if (confirmTarget.type === "refill") {
            await deleteRefill(confirmTarget.refill.id);
            showToast(t("refillDeletedToast"));
          } else if (confirmTarget.type === "reminder") {
            await deleteReminder(confirmTarget.reminder.id);
            showToast(t("reminderDeletedToast"));
          } else {
            await deleteExpense(confirmTarget.expense.id);
            showToast(t("expenseDeletedToast"));
          }
        }}
      />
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
