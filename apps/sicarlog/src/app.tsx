import "./theme.css";
import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { useLiveQuery } from "dexie-react-hooks";
import { useAuthSync, useTheme } from "@siloggers/core/hooks";
import {
  AuthGate,
  ConfirmModal,
  Footer,
  Navbar,
  Toast,
  useToast,
} from "@siloggers/core/ui";
import {
  deleteExpense,
  deleteRefill,
  deleteVehicle,
  exportAllData,
  localDb,
  saveExpense,
  saveRefill,
  saveVehicle,
  syncTables,
  syncWithServer,
  type ExpenseRecord,
  type RefillRecord,
  type SaveExpenseInput,
  type SaveRefillInput,
  type SaveVehicleInput,
  type VehicleRecord,
} from "./db.ts";
import { VehicleDropdown } from "./components/VehicleDropdown.tsx";
import { useActiveVehicle } from "./hooks/useActiveVehicle.ts";
import { useHashRoute } from "./hooks/useHashRoute.ts";
import { t } from "./i18n/es.ts";
import { AddExpensePage } from "./pages/AddExpensePage.tsx";
import { AddFuelPage } from "./pages/AddFuelPage.tsx";
import { AddVehiclePage } from "./pages/AddVehiclePage.tsx";
import { ExpenseListPage } from "./pages/ExpenseListPage.tsx";
import { FuelListPage } from "./pages/FuelListPage.tsx";
import { StatsPage } from "./pages/StatsPage.tsx";
import { VehicleListPage } from "./pages/VehicleListPage.tsx";
import type { PageName } from "./types.ts";

type ConfirmDeleteTarget =
  | { type: "vehicle"; vehicle: VehicleRecord }
  | { type: "refill"; refill: RefillRecord }
  | { type: "expense"; expense: ExpenseRecord }
  | null;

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
  const { page, editId } = useHashRoute();
  const { message: toastMessage, showToast, dismissToast } = useToast();
  const [confirmTarget, setConfirmTarget] =
    useState<ConfirmDeleteTarget>(null);

  const vehicles = useLiveQuery(
    async () => {
      const rows = await localDb.vehicles.where("deleted").equals(0).toArray();
      rows.sort((a, b) => a.name.localeCompare(b.name));
      return rows;
    },
    [],
    [] as VehicleRecord[]
  );

  const { activeVehicleId, activeVehicle, selectVehicle } =
    useActiveVehicle(vehicles);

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

  const editingVehicle = useMemo(
    () => (editId ? vehicles.find((v) => v.id === editId) : undefined),
    [vehicles, editId]
  );

  const editingFuelLog = useMemo(
    () => (editId ? fuelLogs.find((l) => l.id === editId) : undefined),
    [fuelLogs, editId]
  );

  const editingExpense = useMemo(
    () => (editId ? expenses.find((e) => e.id === editId) : undefined),
    [expenses, editId]
  );

  const handleSaveVehicle = async (input: SaveVehicleInput, id?: string) => {
    const saved = await saveVehicle(input, id);
    selectVehicle(saved.id);
    showToast(t("vehicleSavedToast"));
    window.location.hash = id ? "#vehicles" : "#stats";
  };

  const handleSaveRefill = async (input: SaveRefillInput, id?: string) => {
    await saveRefill(input, id);
    showToast(t("refillSavedToast"));
    window.location.hash = "#fuel";
  };

  const handleSaveExpense = async (input: SaveExpenseInput, id?: string) => {
    await saveExpense(input, id);
    showToast(t("expenseSavedToast"));
    window.location.hash = "#expenses";
  };

  if (!user) {
    return (
      <AuthGate
        appName={t("appName")}
        authChecked={authChecked}
        onRetry={() => void checkSession()}
      />
    );
  }

  const currentPage: PageName = vehicles.length === 0 ? "add-vehicle" : page;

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
      >
        <VehicleDropdown
          vehicles={vehicles}
          activeVehicle={activeVehicle}
          onSelect={selectVehicle}
        />
      </Navbar>
      <main className="container py-4 flex-grow-1">
        {activeVehicle && currentPage === "fuel" && (
          <FuelListPage
            vehicle={activeVehicle}
            fuelLogs={fuelLogs}
            onRemoveRefill={(refill) =>
              setConfirmTarget({ type: "refill", refill })
            }
          />
        )}

        {activeVehicle && currentPage === "add-fuel" && (
          <AddFuelPage
            key={editingFuelLog?.id ?? "new-fuel"}
            vehicle={activeVehicle}
            initialLog={editingFuelLog}
            onSaveRefill={handleSaveRefill}
          />
        )}

        {activeVehicle && currentPage === "expenses" && (
          <ExpenseListPage
            vehicle={activeVehicle}
            expenses={expenses}
            onRemoveExpense={(expense) =>
              setConfirmTarget({ type: "expense", expense })
            }
          />
        )}

        {activeVehicle && currentPage === "add-expense" && (
          <AddExpensePage
            key={editingExpense?.id ?? "new-expense"}
            vehicle={activeVehicle}
            initialExpense={editingExpense}
            onSaveExpense={handleSaveExpense}
          />
        )}

        {activeVehicle && currentPage === "stats" && (
          <StatsPage
            vehicle={activeVehicle}
            fuelLogs={fuelLogs}
            expenses={expenses}
          />
        )}

        {currentPage === "vehicles" && (
          <VehicleListPage
            vehicles={vehicles}
            activeVehicleId={activeVehicleId}
            onSelectVehicle={selectVehicle}
            onRemoveVehicle={(vehicle) =>
              setConfirmTarget({ type: "vehicle", vehicle })
            }
          />
        )}

        {currentPage === "add-vehicle" && (
          <AddVehiclePage
            key={editingVehicle?.id ?? "new-vehicle"}
            hasVehicles={vehicles.length > 0}
            initialVehicle={editingVehicle}
            onSaveVehicle={handleSaveVehicle}
          />
        )}
      </main>
      <Footer
        appName={t("appName")}
        exportPrefix="sicarlog"
        onExport={exportAllData}
      />
      <ConfirmModal
        open={confirmTarget !== null}
        question={
          confirmTarget?.type === "vehicle"
            ? t("confirmDeleteVehicle", confirmTarget.vehicle.name)
            : confirmTarget?.type === "refill"
              ? t("confirmDeleteRefill")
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
