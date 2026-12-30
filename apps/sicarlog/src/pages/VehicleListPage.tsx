import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ConfirmModal,
  EmptyState,
  Icon,
  PageHeader,
} from "@siloggers/core/ui";
import { deleteVehicle, localDb, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { VehicleItem } from "../components/VehicleItem.tsx";

interface VehicleListPageProps {
  vehicles: readonly VehicleRecord[];
  activeVehicleId: string;
  onSelectVehicle: (id: string) => void;
  onToast: (message: string) => void;
}

export function VehicleListPage({
  vehicles,
  activeVehicleId,
  onSelectVehicle,
  onToast,
}: VehicleListPageProps) {
  const [confirmTarget, setConfirmTarget] = useState<VehicleRecord | null>(
    null
  );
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

  return (
    <section>
      <PageHeader
        title={t("vehiclesHeading")}
        actionHref={vehicles.length > 0 ? "#/vehicles/new" : undefined}
        actionLabel={vehicles.length > 0 ? t("addVehicleAction") : undefined}
        actionIcon="plus-lg"
      />

      {vehicles.length === 0 ? (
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
      ) : (
        <>
          <ul className="list-group list-group-flush rounded-3 overflow-hidden">
            {vehicles.map((v) => (
              <VehicleItem
                key={v.id}
                vehicle={v}
                isActive={v.id === activeVehicleId}
                isShared={sharedVehicleIds.has(v.id)}
                onSelect={onSelectVehicle}
                onRemove={setConfirmTarget}
              />
            ))}
          </ul>

          <p className="text-body-secondary small mt-2 mb-0 text-end">
            {t("vehiclesCount", vehicles.length)}
          </p>
        </>
      )}

      <ConfirmModal
        open={confirmTarget !== null}
        question={
          confirmTarget ? t("confirmDeleteVehicle", confirmTarget.name) : ""
        }
        onClose={() => setConfirmTarget(null)}
        onConfirm={async () => {
          if (!confirmTarget) return;
          await deleteVehicle(confirmTarget.id);
          onToast(t("vehicleDeletedToast"));
        }}
      />
    </section>
  );
}
