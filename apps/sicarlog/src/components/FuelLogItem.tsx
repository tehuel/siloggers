import React from "react";
import { Icon } from "@siloggers/core/ui";
import type { RefillRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { calcRefillMetrics } from "../stats.ts";
import { getFuelTypeLabel, getVehicleUnits } from "../types.ts";

function formatRefillDate(raw: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString("es-AR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface FuelLogItemProps {
  log: RefillRecord;
  previousLog?: RefillRecord;
  vehicle: VehicleRecord;
  onRemove: (log: RefillRecord) => void;
}

export function FuelLogItem({
  log,
  previousLog,
  vehicle,
  onRemove,
}: FuelLogItemProps) {
  const units = getVehicleUnits(vehicle.consumption_unit);
  const { pricePerUnit, distanceDelta, consumption, pricePerDistance } =
    calcRefillMetrics(log, previousLog, units.consumption);

  const metaParts = [
    log.fuel_type ? getFuelTypeLabel(log.fuel_type) : null,
    log.station,
    log.notes,
    log.synced === 0 ? t("localBadge") : null,
  ].filter(Boolean);

  return (
    <tr className="text-nowrap">
      <td className="ps-0 py-3">
        <div className="fw-semibold">{formatRefillDate(log.date)}</div>
        {metaParts.length > 0 && (
          <div
            className="small text-body-secondary text-truncate"
            style={{ maxWidth: "14rem" }}
          >
            {metaParts.join(" · ")}
          </div>
        )}
      </td>

      <td className="py-3">
        <div className="fw-semibold">{`${log.volume} ${units.volume}`}</div>
        <div className="small text-body-secondary">
          {pricePerUnit !== null
            ? `$${pricePerUnit.toFixed(2)}/${units.volume}`
            : "—"}
        </div>
      </td>

      <td className="py-3">
        <div className="fw-semibold">{`${log.odometer.toLocaleString()} ${units.distance}`}</div>
        <div className="small text-body-secondary">
          {distanceDelta !== null
            ? `+${distanceDelta.toLocaleString()} ${units.distance}`
            : "—"}
        </div>
      </td>

      <td className="py-3">
        <div className="fw-semibold">
          {consumption !== null
            ? `${consumption.toFixed(2)} ${units.consumption}`
            : "—"}
        </div>
        <div className="small text-body-secondary">
          {pricePerDistance !== null
            ? `$${pricePerDistance.toFixed(2)}/${units.distance}`
            : "—"}
        </div>
      </td>

      <td className="py-3 text-end">
        <strong className="fs-6">{`$${log.total_cost.toFixed(2)}`}</strong>
      </td>

      <td className="pe-0 py-3 text-end">
        <div className="d-inline-flex align-items-center gap-1">
          <a
            href={`#add-fuel/${encodeURIComponent(log.id)}`}
            className="btn btn-link btn-sm text-body-secondary p-1 text-decoration-none lh-1"
            title={t("editAction")}
            aria-label={t("editAction")}
          >
            <Icon name="pencil" />
          </a>
          <button
            type="button"
            className="btn btn-link btn-sm link-danger p-1 text-decoration-none lh-1"
            onClick={() => onRemove(log)}
            title={t("deleteAction")}
            aria-label={t("deleteAction")}
          >
            <Icon name="trash3" />
          </button>
        </div>
      </td>
    </tr>
  );
}
