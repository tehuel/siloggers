import React from "react";
import { Icon } from "@siloggers/core/ui";
import type { ExpenseRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { getExpenseCategoryLabel, getVehicleUnits } from "../types.ts";

function formatShortDate(raw: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split("-");
    return `${d}/${m}/${y!.slice(2)}`;
  }
  return raw;
}

interface ExpenseItemProps {
  expense: ExpenseRecord;
  vehicle: VehicleRecord;
  onRemove: (expense: ExpenseRecord) => void;
}

export function ExpenseItem({ expense, vehicle, onRemove }: ExpenseItemProps) {
  const units = getVehicleUnits(vehicle.consumption_unit);

  return (
    <tr className="text-nowrap">
      <td className="ps-3 py-2">
        <div className="fw-semibold">{formatShortDate(expense.date)}</div>
        {expense.synced === 0 && (
          <div className="small text-body-secondary">{t("localBadge")}</div>
        )}
      </td>

      <td className="py-2">
        <div className="fw-semibold">{expense.description}</div>
      </td>

      <td className="py-2">
        <span className="badge text-bg-secondary fw-normal">
          {getExpenseCategoryLabel(expense.category)}
        </span>
      </td>

      <td className="py-2">
        {expense.odometer
          ? `${expense.odometer.toLocaleString()} ${units.distance}`
          : "—"}
      </td>

      <td className="py-2 text-end">
        <strong className="fs-6">{`$${expense.amount.toFixed(2)}`}</strong>
      </td>

      <td className="pe-2 py-2 text-end">
        <div className="d-inline-flex align-items-center gap-1">
          <a
            href={`#add-expense/${encodeURIComponent(expense.id)}`}
            className="btn btn-link btn-sm text-body-secondary p-1 text-decoration-none lh-1"
            title={t("editAction")}
            aria-label={t("editAction")}
          >
            <Icon name="pencil" />
          </a>
          <button
            type="button"
            className="btn btn-link btn-sm link-danger p-1 text-decoration-none lh-1"
            onClick={() => onRemove(expense)}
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
