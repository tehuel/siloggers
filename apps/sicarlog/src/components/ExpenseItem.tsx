import React from "react";
import { Icon } from "@siloggers/core/ui";
import type { ExpenseRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import {
  formatCurrency,
  formatNumber,
  getExpenseCategoryLabel,
} from "../types.ts";

function formatShortDate(raw: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split("-");
    return `${d}/${m}/${y!.slice(2)}`;
  }
  return raw;
}

interface ExpenseItemProps {
  expense: ExpenseRecord;
  isShared?: boolean;
  onRemove: (expense: ExpenseRecord) => void;
}

export function ExpenseItem({
  expense,
  isShared = false,
  onRemove,
}: ExpenseItemProps) {
  const metaParts = [
    isShared ? expense.user_id : null,
    expense.synced === 0 ? t("localBadge") : null,
  ].filter(Boolean);

  return (
    <tr className="text-nowrap">
      <td className="ps-3 py-2">
        <div className="fw-semibold">{formatShortDate(expense.date)}</div>
        {metaParts.length > 0 && (
          <div className="small text-body-secondary">
            {metaParts.join(" · ")}
          </div>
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
        {expense.odometer ? formatNumber(expense.odometer) : "—"}
      </td>

      <td className="py-2 text-end">
        <strong className="fs-6">{formatCurrency(expense.amount)}</strong>
      </td>

      <td className="pe-2 py-2 text-end">
        <div className="d-inline-flex align-items-center gap-1">
          <a
            href={`#/expenses/${encodeURIComponent(expense.id)}/edit`}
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
