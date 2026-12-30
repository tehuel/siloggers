import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { filterByTimeFrame, type TimeFrame } from "@siloggers/core/timeframe";
import {
  ConfirmModal,
  EmptyState,
  PageHeader,
  Pagination,
  SummaryStrip,
  TimeFrameFilter,
} from "@siloggers/core/ui";
import {
  deleteExpense,
  getVehicleExpenses,
  isVehicleShared,
  type ExpenseRecord,
  type VehicleRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import { formatCurrency, getVehicleUnits, PAGE_SIZE } from "../types.ts";
import { ExpenseItem } from "../components/ExpenseItem.tsx";

interface ExpenseListPageProps {
  vehicle: VehicleRecord;
  onToast: (message: string) => void;
}

export function ExpenseListPage({ vehicle, onToast }: ExpenseListPageProps) {
  const [page, setPage] = useState(1);
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("all");
  const [confirmTarget, setConfirmTarget] = useState<ExpenseRecord | null>(
    null
  );
  const expenses = useLiveQuery(
    () => getVehicleExpenses(vehicle.id),
    [vehicle.id],
    [] as ExpenseRecord[]
  );
  const isShared = useLiveQuery(
    () => isVehicleShared(vehicle.id),
    [vehicle.id],
    false
  );
  const units = getVehicleUnits(vehicle.consumption_unit);

  const filteredExpenses = useMemo(
    () => filterByTimeFrame(expenses, (e) => e.date, timeFrame),
    [expenses, timeFrame]
  );

  const { total, average } = useMemo(() => {
    const sum = filteredExpenses.reduce((acc, e) => acc + e.amount, 0);
    return {
      total: sum,
      average: filteredExpenses.length > 0 ? sum / filteredExpenses.length : 0,
    };
  }, [filteredExpenses]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredExpenses.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pagedExpenses = filteredExpenses.slice(start, start + PAGE_SIZE);

  return (
    <section>
      <PageHeader
        title={t("expensesHeading")}
        actionHref="#/expenses/new"
        actionLabel={t("addExpenseAction")}
        actionIcon="plus-lg"
      />

      {expenses.length > 0 && (
        <div className="mb-3">
          <TimeFrameFilter
            value={timeFrame}
            onChange={(next) => {
              setTimeFrame(next);
              setPage(1);
            }}
          />
        </div>
      )}

      {filteredExpenses.length > 0 && (
        <SummaryStrip
          items={[
            { label: t("summaryTotalLabel"), value: formatCurrency(total) },
            { label: t("summaryAverageLabel"), value: formatCurrency(average) },
          ]}
        />
      )}

      {expenses.length === 0 ? (
        <EmptyState description={t("noExpenses")} />
      ) : filteredExpenses.length === 0 ? (
        <EmptyState description={t("noItemsInTimeFrame")} />
      ) : (
        <div className="card border-0 bg-body rounded-3 overflow-hidden">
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
                    isShared={isShared}
                    onRemove={setConfirmTarget}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        ariaLabel={t("expensesHeading")}
        countLabel={
          filteredExpenses.length > 0
            ? t("expensesCount", filteredExpenses.length)
            : undefined
        }
        onPageChange={setPage}
      />

      <ConfirmModal
        open={confirmTarget !== null}
        question={t("confirmDeleteExpense")}
        onClose={() => setConfirmTarget(null)}
        onConfirm={async () => {
          if (!confirmTarget) return;
          await deleteExpense(confirmTarget.id);
          onToast(t("expenseDeletedToast"));
        }}
      />
    </section>
  );
}
