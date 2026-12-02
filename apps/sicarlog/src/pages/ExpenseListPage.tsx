import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { WebhooksSection } from "@siloggers/core/ui";
import {
  deleteWebhook,
  localDb,
  type ExpenseRecord,
  type VehicleRecord,
  type WebhookRecord,
} from "../db.ts";
import { t } from "../i18n/es.ts";
import {
  EXPENSE_CATEGORIES,
  formatCurrency,
  getExpenseCategoryLabel,
  getVehicleUnits,
  PAGE_SIZE,
  type ExpenseCategory,
} from "../types.ts";
import { EmptyState } from "../components/EmptyState.tsx";
import { ExpenseItem } from "../components/ExpenseItem.tsx";
import { PageHeader } from "../components/PageHeader.tsx";
import { Pagination } from "../components/Pagination.tsx";

function summarizeExpenseWebhook(wh: WebhookRecord): string | undefined {
  if (!wh.defaults_json) return undefined;
  try {
    const defaults = JSON.parse(wh.defaults_json) as Record<string, unknown>;
    const parts: string[] = [];
    if (
      typeof defaults.category === "string" &&
      EXPENSE_CATEGORIES.includes(defaults.category as ExpenseCategory)
    ) {
      parts.push(getExpenseCategoryLabel(defaults.category as ExpenseCategory));
    }
    if (typeof defaults.amount === "number" && Number.isFinite(defaults.amount)) {
      parts.push(formatCurrency(defaults.amount));
    }
    if (typeof defaults.description === "string" && defaults.description) {
      parts.push(defaults.description);
    }
    return parts.join(" · ") || undefined;
  } catch {
    return undefined;
  }
}

interface ExpenseListPageProps {
  vehicle: VehicleRecord;
  expenses: readonly ExpenseRecord[];
  onRemoveExpense: (expense: ExpenseRecord) => void;
  onToast: (message: string) => void;
}

export function ExpenseListPage({
  vehicle,
  expenses,
  onRemoveExpense,
  onToast,
}: ExpenseListPageProps) {
  const [page, setPage] = useState(1);
  const units = getVehicleUnits(vehicle.consumption_unit);

  const webhooks = useLiveQuery(
    async () => {
      const rows = await localDb.webhooks
        .where("vehicle_id")
        .equals(vehicle.id)
        .filter((w) => w.deleted === 0 && w.target === "expense")
        .toArray();
      rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return rows;
    },
    [vehicle.id],
    [] as WebhookRecord[]
  );

  const totalPages = Math.max(1, Math.ceil(expenses.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pagedExpenses = expenses.slice(start, start + PAGE_SIZE);

  return (
    <section>
      <PageHeader
        title={t("expensesHeading")}
        actionHref="#/expenses/new"
        actionLabel={`+ ${t("addExpenseAction")}`}
      />

      <div className="card border-0 bg-body rounded-3 overflow-hidden">
        {expenses.length === 0 ? (
          <EmptyState message={t("noExpenses")} />
        ) : (
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr className="small text-body-secondary">
                  <th scope="col" className="ps-3 py-2 fw-normal">
                    {t("dateLabel")}
                  </th>
                  <th scope="col" className="py-2 fw-normal">
                    {t("descriptionCol")}
                  </th>
                  <th scope="col" className="py-2 fw-normal">
                    {t("categoryLabel")}
                  </th>
                  <th scope="col" className="py-2 fw-normal">
                    {`${t("odometerLabel")} (${units.distance})`}
                  </th>
                  <th scope="col" className="py-2 text-end fw-normal">
                    {`${t("amountLabel")} ($)`}
                  </th>
                  <th
                    scope="col"
                    className="pe-2 py-2"
                    aria-label={t("actionsLabel")}
                  />
                </tr>
              </thead>
              <tbody>
                {pagedExpenses.map((exp) => (
                  <ExpenseItem
                    key={exp.id}
                    expense={exp}
                    onRemove={onRemoveExpense}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {expenses.length > 0 && (
        <p className="text-body-secondary small mt-2 mb-0 text-end">
          {t("expensesCount", expenses.length)}
        </p>
      )}

      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        ariaLabel={t("expensesHeading")}
        onPageChange={setPage}
      />

      <WebhooksSection
        items={webhooks.map((wh) => ({
          id: wh.id,
          label: wh.label,
          token: wh.token,
          summary: summarizeExpenseWebhook(wh),
          synced: wh.synced,
        }))}
        createHref="#/expenses/webhooks/new"
        onDelete={deleteWebhook}
        onToast={onToast}
        deletedToast={t("webhookDeletedToast")}
      />
    </section>
  );
}
