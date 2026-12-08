import React from "react";
import { Icon } from "@siloggers/core/ui";
import type { RefillRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { calcRefillMetrics } from "../stats.ts";
import {
  formatCurrency,
  formatNumber,
  formatShortDate,
  getFuelTypeLabel,
  getVehicleUnits,
} from "../types.ts";

interface FuelLogItemProps {
  log: RefillRecord;
  previousLog?: RefillRecord;
  vehicle: VehicleRecord;
  isShared?: boolean;
  onRemove: (log: RefillRecord) => void;
}

export function FuelLogItem({
  log,
  previousLog,
  vehicle,
  isShared = false,
  onRemove,
}: FuelLogItemProps) {
  const units = getVehicleUnits(vehicle.consumption_unit);
  const { pricePerUnit, distanceDelta, consumption, pricePerDistance } =
    calcRefillMetrics(log, previousLog, units.consumption);

  const hasLocation = log.latitude != null && log.longitude != null;
  const metaParts = [
    isShared ? log.user_id : null,
    log.fuel_type ? getFuelTypeLabel(log.fuel_type) : null,
    log.station,
    log.missed === 1 ? t("missedRefillBadge") : null,
    log.notes,
    log.synced === 0 ? t("localBadge") : null,
  ].filter(Boolean);

  return (
    <tr className="text-nowrap">
      <td className="ps-3 py-2">
        <div className="fw-semibold d-flex align-items-center gap-1">
          <span>{formatShortDate(log.date)}</span>
          {hasLocation && (
            <a
              href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-body-secondary lh-1"
              title={t("openLocationInMap")}
              aria-label={t("openLocationInMap")}
            >
              <Icon name="geo-alt" className="small" />
            </a>
          )}
        </div>
        {metaParts.length > 0 && (
          <div
            className="small text-body-secondary text-truncate"
            style={{ maxWidth: "10rem" }}
          >
            {metaParts.join(" · ")}
          </div>
        )}
      </td>

      <td className="py-2">
        <div className="fw-semibold">{formatNumber(log.volume, 2)}</div>
        <div className="small text-body-secondary">
          {pricePerUnit !== null
            ? `${formatCurrency(pricePerUnit)}/${units.volume}`
            : "—"}
        </div>
      </td>

      <td className="py-2">
        <div className="fw-semibold">{formatNumber(log.odometer)}</div>
        <div className="small text-body-secondary">
          {distanceDelta !== null
            ? `+${formatNumber(distanceDelta)}`
            : "—"}
        </div>
      </td>

      <td className="py-2">
        <div className="fw-semibold">
          {consumption !== null ? formatNumber(consumption, 1) : "—"}
        </div>
        <div className="small text-body-secondary">
          {pricePerDistance !== null
            ? `${formatCurrency(pricePerDistance)}/${units.distance}`
            : "—"}
        </div>
      </td>

      <td className="py-2 text-end">
        <strong className="fs-6">{formatCurrency(log.total_cost)}</strong>
      </td>

      <td className="pe-2 py-2 text-end">
        <div className="d-inline-flex align-items-center gap-1">
          <a
            href={`#/fuel/${encodeURIComponent(log.id)}/edit`}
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
