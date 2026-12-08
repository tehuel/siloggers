import React from "react";
import { PageHeader } from "@siloggers/core/ui";
import type { VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { VehicleItem } from "../components/VehicleItem.tsx";

interface VehicleListPageProps {
  vehicles: readonly VehicleRecord[];
  activeVehicleId: string;
  sharedVehicleIds: ReadonlySet<string>;
  onSelectVehicle: (id: string) => void;
  onRemoveVehicle: (vehicle: VehicleRecord) => void;
}

export function VehicleListPage({
  vehicles,
  activeVehicleId,
  sharedVehicleIds,
  onSelectVehicle,
  onRemoveVehicle,
}: VehicleListPageProps) {
  return (
    <section>
      <PageHeader
        title={t("vehiclesHeading")}
        actionHref="#/vehicles/new"
        actionLabel={t("addVehicleAction")}
        actionIcon="plus-lg"
      />

      <ul className="list-group list-group-flush rounded-3 overflow-hidden">
        {vehicles.map((v) => (
          <VehicleItem
            key={v.id}
            vehicle={v}
            isActive={v.id === activeVehicleId}
            isShared={sharedVehicleIds.has(v.id)}
            onSelect={onSelectVehicle}
            onRemove={onRemoveVehicle}
          />
        ))}
      </ul>

      <p className="text-body-secondary small mt-2 mb-0 text-end">
        {t("vehiclesCount", vehicles.length)}
      </p>
    </section>
  );
}
