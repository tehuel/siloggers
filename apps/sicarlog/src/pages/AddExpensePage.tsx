import React, { useState } from "react";
import { format, isValid, parseISO } from "date-fns";
import { FormActions, ResourceBreadcrumb } from "@siloggers/core/ui";
import type {
  ExpenseRecord,
  SaveExpenseInput,
  VehicleRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import {
  EXPENSE_CATEGORIES,
  getExpenseCategoryLabel,
  getVehicleUnits,
  type ExpenseCategory,
} from "../types.ts";

interface AddExpensePageProps {
  vehicle: VehicleRecord;
  initialExpense?: ExpenseRecord;
  onSaveExpense: (input: SaveExpenseInput, id?: string) => Promise<void>;
}

export function AddExpensePage({
  vehicle,
  initialExpense,
  onSaveExpense,
}: AddExpensePageProps) {
  const [submitting, setSubmitting] = useState(false);
  const units = getVehicleUnits(vehicle.consumption_unit);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    const fd = new FormData(e.currentTarget);
    const amount = Number(fd.get("amount"));
    const description = String(fd.get("description") || "").trim();
    const odometerRaw = String(fd.get("odometer") || "").trim();
    if (Number.isNaN(amount) || amount <= 0 || !description) return;

    setSubmitting(true);
    try {
      await onSaveExpense(
        {
          vehicle_id: vehicle.id,
          date: String(fd.get("date") || "") || format(new Date(), "yyyy-MM-dd"),
          category:
            (fd.get("category") as ExpenseCategory) || "maintenance",
          amount,
          odometer: odometerRaw ? Number(odometerRaw) : null,
          description,
        },
        initialExpense?.id
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <ResourceBreadcrumb
        name={t("expensesHeading")}
        href="#/expenses"
        section={initialExpense ? t("editExpenseTitle") : t("newExpenseTitle")}
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="row g-3 mb-3">
          <div className="col-12 col-sm-6">
            <label className="form-label small fw-medium">
              {t("descriptionCol")}
            </label>
            <input
              type="text"
              name="description"
              className="form-control"
              placeholder={t("descriptionPlaceholder")}
              defaultValue={initialExpense?.description ?? ""}
              autoFocus
              required
            />
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label small fw-medium">
              {t("amountLabel")}
            </label>
            <div className="input-group">
              <input
                type="number"
                name="amount"
                step="0.01"
                className="form-control"
                placeholder="120.00"
                defaultValue={initialExpense?.amount}
                required
              />
              <span className="input-group-text text-body-secondary">$</span>
            </div>
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label small fw-medium">
              {t("categoryLabel")}
            </label>
            <select
              name="category"
              className="form-select"
              defaultValue={initialExpense?.category ?? "maintenance"}
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {getExpenseCategoryLabel(cat)}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label small fw-medium">
              {t("dateLabel")}
            </label>
            <input
              type="date"
              name="date"
              className="form-control"
              defaultValue={(() => {
                const parsed = initialExpense?.date
                  ? parseISO(initialExpense.date)
                  : new Date();
                return format(
                  isValid(parsed) ? parsed : new Date(),
                  "yyyy-MM-dd"
                );
              })()}
              required
            />
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("odometerOptionalLabel")}
            </label>
            <div className="input-group">
              <input
                type="number"
                name="odometer"
                step="1"
                className="form-control"
                placeholder="45000"
                defaultValue={initialExpense?.odometer ?? ""}
              />
              <span className="input-group-text text-body-secondary">
                {units.distance}
              </span>
            </div>
          </div>
        </div>
        <FormActions
          cancelHref={initialExpense ? "#/expenses" : "#/"}
          submitLabel={t("saveAction")}
          submitting={submitting}
        />
      </form>
    </section>
  );
}
