import React, { useEffect, useMemo, useState } from "react";
import type { ExpenseRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { PAGE_SIZE } from "../types.ts";
import { EmptyState } from "../components/EmptyState.tsx";
import { ExpenseItem } from "../components/ExpenseItem.tsx";
import { PageHeader } from "../components/PageHeader.tsx";
import { Pagination } from "../components/Pagination.tsx";

interface ExpenseListPageProps {
  vehicle: VehicleRecord;
  expenses: readonly ExpenseRecord[];
  onRemoveExpense: (expense: ExpenseRecord) => void;
}

export function ExpenseListPage({
  vehicle,
  expenses,
  onRemoveExpense,
}: ExpenseListPageProps) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [vehicle.id]);

  const totalPages = Math.max(1, Math.ceil(expenses.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedExpenses = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return expenses.slice(start, start + PAGE_SIZE);
  }, [expenses, safePage]);

  return (
    <section>
      <PageHeader
        title={t("expensesHeading")}
        actionHref="#add-expense"
        actionLabel={`+ ${t("addExpenseAction")}`}
      />

      <div className="card border-0 bg-body rounded-3">
        <div className="card-body p-3">
          {expenses.length === 0 ? (
            <EmptyState message={t("noExpenses")} />
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr className="small text-body-secondary">
                    <th scope="col" className="ps-0 fw-normal">
                      {t("dateLabel")}
                    </th>
                    <th scope="col" className="fw-normal">
                      {t("descriptionCol")}
                    </th>
                    <th scope="col" className="fw-normal">
                      {t("categoryLabel")}
                    </th>
                    <th scope="col" className="fw-normal">
                      {t("odometerCol")}
                    </th>
                    <th scope="col" className="text-end fw-normal">
                      {t("amountCol")}
                    </th>
                    <th
                      scope="col"
                      className="pe-0"
                      aria-label={t("actionsLabel")}
                    />
                  </tr>
                </thead>
                <tbody>
                  {pagedExpenses.map((exp) => (
                    <ExpenseItem
                      key={exp.id}
                      expense={exp}
                      vehicle={vehicle}
                      onRemove={onRemoveExpense}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
    </section>
  );
}
