import React from "react";
import { Icon } from "@siloggers/core/ui";
import type { RefillRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { calcRefillMetrics } from "../stats.ts";
import { getFuelTypeLabel, getVehicleUnits } from "../types.ts";

function formatShortDate(raw: string): { date: string; time: string | null } {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split("-");
    return { date: `${d}/${m}/${y!.slice(2)}`, time: null };
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return { date: raw, time: null };
  const date = parsed.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
  const time = parsed.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return { date, time };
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

  const { date, time } = formatShortDate(log.date);
  const metaParts = [
    time,
    log.fuel_type ? getFuelTypeLabel(log.fuel_type) : null,
    log.station,
    log.notes,
    log.synced === 0 ? t("localBadge") : null,
  ].filter(Boolean);

  return (
    <tr className="text-nowrap">
      <td className="ps-3 py-2">
        <div className="fw-semibold">{date}</div>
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
        <div className="fw-semibold">{`${log.volume} ${units.volume}`}</div>
        <div className="small text-body-secondary">
          {pricePerUnit !== null
            ? `$${pricePerUnit.toFixed(2)}/${units.volume}`
            : "—"}
        </div>
      </td>

      <td className="py-2">
        <div className="fw-semibold">{`${log.odometer.toLocaleString()} ${units.distance}`}</div>
        <div className="small text-body-secondary">
          {distanceDelta !== null
            ? `+${distanceDelta.toLocaleString()} ${units.distance}`
            : "—"}
        </div>
      </td>

      <td className="py-2">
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

      <td className="py-2 text-end">
        <strong className="fs-6">{`$${log.total_cost.toFixed(2)}`}</strong>
      </td>

      <td className="pe-2 py-2 text-end">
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
