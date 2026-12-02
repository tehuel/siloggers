import React from "react";
import type { VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { PageHeader } from "../components/PageHeader.tsx";
import { VehicleItem } from "../components/VehicleItem.tsx";

interface VehicleListPageProps {
  vehicles: readonly VehicleRecord[];
  activeVehicleId: string;
  onSelectVehicle: (id: string) => void;
  onRemoveVehicle: (vehicle: VehicleRecord) => void;
}

export function VehicleListPage({
  vehicles,
  activeVehicleId,
  onSelectVehicle,
  onRemoveVehicle,
}: VehicleListPageProps) {
  return (
    <section>
      <PageHeader
        title={t("vehiclesHeading")}
        actionHref="#/vehicles/new"
        actionLabel={`+ ${t("addVehicleAction")}`}
      />

      <div className="card border-0 bg-body rounded-3">
        <div className="card-body p-3">
          <ul className="list-group list-group-flush">
            {vehicles.map((v) => (
              <VehicleItem
                key={v.id}
                vehicle={v}
                isActive={v.id === activeVehicleId}
                onSelect={onSelectVehicle}
                onRemove={onRemoveVehicle}
              />
            ))}
          </ul>
        </div>
      </div>

      <p className="text-body-secondary small mt-2 mb-0 text-end">
        {t("vehiclesCount", vehicles.length)}
      </p>
    </section>
  );
}
