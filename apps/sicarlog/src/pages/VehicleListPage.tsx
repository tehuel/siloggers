import React, { useState } from "react";
import type { VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { PageHeader } from "../components/PageHeader.tsx";
import { VehicleItem } from "../components/VehicleItem.tsx";
import { WebhooksModal } from "../components/WebhooksModal.tsx";

interface VehicleListPageProps {
  vehicles: readonly VehicleRecord[];
  activeVehicleId: string;
  onSelectVehicle: (id: string) => void;
  onRemoveVehicle: (vehicle: VehicleRecord) => void;
  onToast: (message: string) => void;
}

export function VehicleListPage({
  vehicles,
  activeVehicleId,
  onSelectVehicle,
  onRemoveVehicle,
  onToast,
}: VehicleListPageProps) {
  const [webhooksVehicle, setWebhooksVehicle] = useState<VehicleRecord | null>(
    null
  );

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
                onWebhooks={setWebhooksVehicle}
                onRemove={onRemoveVehicle}
              />
            ))}
          </ul>
        </div>
      </div>

      <p className="text-body-secondary small mt-2 mb-0 text-end">
        {t("vehiclesCount", vehicles.length)}
      </p>

      <WebhooksModal
        vehicle={webhooksVehicle}
        onClose={() => setWebhooksVehicle(null)}
        onToast={onToast}
      />
    </section>
  );
}
