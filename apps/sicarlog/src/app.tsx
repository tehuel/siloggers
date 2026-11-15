import "./theme.css";
import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { useLiveQuery } from "dexie-react-hooks";
import { useAuthSync, useTheme } from "@siloggers/core/hooks";
import {
  AuthGate,
  ConfirmModal,
  Navbar,
  Toast,
  useToast,
} from "@siloggers/core/ui";
import {
  deleteVehicle,
  localDb,
  saveVehicle,
  syncTables,
  syncWithServer,
  type SaveVehicleInput,
  type VehicleRecord,
} from "./db.ts";
import { VehicleDropdown } from "./components/VehicleDropdown.tsx";
import { useActiveVehicle } from "./hooks/useActiveVehicle.ts";
import { useHashRoute } from "./hooks/useHashRoute.ts";
import { t } from "./i18n/es.ts";
import { AddVehiclePage } from "./pages/AddVehiclePage.tsx";
import { VehicleListPage } from "./pages/VehicleListPage.tsx";
import type { PageName } from "./types.ts";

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
  const [vehicleToDelete, setVehicleToDelete] = useState<VehicleRecord | null>(
    null
  );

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

  const editingVehicle = useMemo(
    () => (editId ? vehicles.find((v) => v.id === editId) : undefined),
    [vehicles, editId]
  );

  const handleSaveVehicle = async (input: SaveVehicleInput, id?: string) => {
    const saved = await saveVehicle(input, id);
    selectVehicle(saved.id);
    showToast(t("vehicleSavedToast"));
    window.location.hash = id ? "#vehicles" : "#stats";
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
        {(currentPage === "vehicles" || currentPage === "stats") && (
          <VehicleListPage
            vehicles={vehicles}
            activeVehicleId={activeVehicleId}
            onSelectVehicle={selectVehicle}
            onRemoveVehicle={setVehicleToDelete}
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
      <ConfirmModal
        open={vehicleToDelete !== null}
        question={
          vehicleToDelete
            ? t("confirmDeleteVehicle", vehicleToDelete.name)
            : ""
        }
        onClose={() => setVehicleToDelete(null)}
        onConfirm={async () => {
          if (!vehicleToDelete) return;
          await deleteVehicle(vehicleToDelete.id);
          showToast(t("vehicleDeletedToast"));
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
