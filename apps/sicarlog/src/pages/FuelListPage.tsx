import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { WebhooksSection } from "@siloggers/core/ui";
import {
  deleteWebhook,
  localDb,
  type RefillRecord,
  type VehicleRecord,
  type WebhookRecord,
} from "../db.ts";
import { t } from "../i18n/es.ts";
import {
  FUEL_TYPES,
  getFuelTypeLabel,
  getVehicleUnits,
  PAGE_SIZE,
  type FuelType,
} from "../types.ts";
import { EmptyState } from "../components/EmptyState.tsx";
import { FuelLogItem } from "../components/FuelLogItem.tsx";
import { PageHeader } from "../components/PageHeader.tsx";
import { Pagination } from "../components/Pagination.tsx";

function summarizeRefillWebhook(wh: WebhookRecord): string | undefined {
  if (!wh.defaults_json) return undefined;
  try {
    const defaults = JSON.parse(wh.defaults_json) as Record<string, unknown>;
    const parts: string[] = [];
    if (
      typeof defaults.fuel_type === "string" &&
      FUEL_TYPES.includes(defaults.fuel_type as FuelType)
    ) {
      parts.push(getFuelTypeLabel(defaults.fuel_type as FuelType));
    }
    if (typeof defaults.station === "string" && defaults.station) {
      parts.push(defaults.station);
    }
    return parts.join(" · ") || undefined;
  } catch {
    return undefined;
  }
}

interface FuelListPageProps {
  vehicle: VehicleRecord;
  fuelLogs: readonly RefillRecord[];
  onRemoveRefill: (log: RefillRecord) => void;
  onToast: (message: string) => void;
}

export function FuelListPage({
  vehicle,
  fuelLogs,
  onRemoveRefill,
  onToast,
}: FuelListPageProps) {
  const [page, setPage] = useState(1);
  const units = getVehicleUnits(vehicle.consumption_unit);

  const webhooks = useLiveQuery(
    async () => {
      const rows = await localDb.webhooks
        .where("vehicle_id")
        .equals(vehicle.id)
        .filter((w) => w.deleted === 0 && w.target === "refill")
        .toArray();
      rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return rows;
    },
    [vehicle.id],
    [] as WebhookRecord[]
  );

  const totalPages = Math.max(1, Math.ceil(fuelLogs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pagedLogs = fuelLogs.slice(start, start + PAGE_SIZE);

  return (
    <section>
      <PageHeader
        title={t("fuelHeading")}
        actionHref="#/fuel/new"
        actionLabel={`+ ${t("addFuelAction")}`}
      />

      <div className="card border-0 bg-body rounded-3 overflow-hidden">
        {fuelLogs.length === 0 ? (
          <EmptyState message={t("noFuelLogs")} />
        ) : (
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr className="small text-body-secondary">
                  <th scope="col" className="ps-3 py-2 fw-normal">
                    {t("dateLabel")}
                  </th>
                  <th scope="col" className="py-2 fw-normal">
                    {`${t("fuelCol")} (${units.volume})`}
                  </th>
                  <th scope="col" className="py-2 fw-normal">
                    {`${t("distanceCol")} (${units.distance})`}
                  </th>
                  <th scope="col" className="py-2 fw-normal">
                    {`${t("consumptionCol")} (${units.consumption})`}
                  </th>
                  <th scope="col" className="py-2 text-end fw-normal">
                    {`${t("totalCol")} ($)`}
                  </th>
                  <th
                    scope="col"
                    className="pe-2 py-2"
                    aria-label={t("actionsLabel")}
                  />
                </tr>
              </thead>
              <tbody>
                {pagedLogs.map((log, index) => (
                  <FuelLogItem
                    key={log.id}
                    log={log}
                    previousLog={fuelLogs[start + index + 1]}
                    vehicle={vehicle}
                    onRemove={onRemoveRefill}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {fuelLogs.length > 0 && (
        <p className="text-body-secondary small mt-2 mb-0 text-end">
          {t("fuelLogsCount", fuelLogs.length)}
        </p>
      )}

      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        ariaLabel={t("fuelHeading")}
        onPageChange={setPage}
      />

      <WebhooksSection
        items={webhooks.map((wh) => ({
          id: wh.id,
          label: wh.label,
          token: wh.token,
          summary: summarizeRefillWebhook(wh),
          synced: wh.synced,
        }))}
        createHref="#/fuel/webhooks/new"
        onDelete={deleteWebhook}
        onToast={onToast}
        deletedToast={t("webhookDeletedToast")}
      />
    </section>
  );
}
