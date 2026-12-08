import React, { useState } from "react";
import { FormActions, OptionGroup, ResourceBreadcrumb } from "@siloggers/core/ui";
import {
  createWebhook,
  type VehicleRecord,
  type WebhookTarget,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import {
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  getExpenseCategoryLabel,
  getFuelTypeLabel,
  type ExpenseCategory,
  type FuelType,
} from "../types.ts";

interface AddWebhookPageProps {
  vehicle: VehicleRecord;
  onToast: (message: string) => void;
}

export function AddWebhookPage({ vehicle, onToast }: AddWebhookPageProps) {
  const [target, setTarget] = useState<WebhookTarget>("refill");
  const [label, setLabel] = useState("");
  const [category, setCategory] = useState<ExpenseCategory | "">("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [fuelType, setFuelType] = useState<FuelType | "">("");
  const [station, setStation] = useState("");
  const [fullTank, setFullTank] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const parsedAmount = amount.trim() === "" ? null : Number(amount.trim());
  const amountValid =
    target !== "expense" ||
    parsedAmount === null ||
    Number.isFinite(parsedAmount);
  const isValid = label.trim().length > 0 && amountValid;
  const backHref = `#/vehicles/${encodeURIComponent(vehicle.id)}/integrations`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || submitting) return;

    const defaults: Record<string, unknown> = {};
    if (target === "expense") {
      if (category) defaults.category = category;
      if (parsedAmount !== null) defaults.amount = parsedAmount;
      if (description.trim()) defaults.description = description.trim();
    } else {
      if (fuelType) defaults.fuel_type = fuelType;
      if (station.trim()) defaults.station = station.trim();
      defaults.full_tank = fullTank;
    }

    setSubmitting(true);
    try {
      await createWebhook({
        vehicle_id: vehicle.id,
        label,
        target,
        defaults,
      });
      onToast(t("webhookCreatedToast"));
      window.location.hash = backHref;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <ResourceBreadcrumb
        name={vehicle.name}
        href="#/vehicles"
        color={vehicle.color}
        parent={{ label: t("integrations"), href: backHref }}
        section={t("newWebhook")}
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="mb-3">
          <label
            htmlFor="sicarlog-wh-label"
            className="form-label small fw-medium"
          >
            <span>{t("webhookLabel")}</span>
            <span className="text-danger ms-1">*</span>
          </label>
          <input
            id="sicarlog-wh-label"
            type="text"
            className="form-control"
            placeholder={t("webhookLabelPlaceholder")}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            autoFocus
            required
          />
        </div>

        <OptionGroup
          label={t("webhookTargetLabel")}
          value={target}
          options={[
            { value: "refill", content: t("fuelHeading") },
            { value: "expense", content: t("expensesHeading") },
          ]}
          onChange={setTarget}
        />

        <p className="text-body-secondary small mb-2">
          {t("webhookDefaultsHeading")}
        </p>

        {target === "expense" ? (
          <div className="row g-3 mb-3">
            <div className="col-12 col-sm-6">
              <select
                aria-label={t("categoryLabel")}
                className="form-select"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ExpenseCategory | "")
                }
              >
                <option value="">{t("categoryLabel")}</option>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {getExpenseCategoryLabel(cat)}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-sm-6">
              <input
                aria-label={t("amountLabel")}
                type="number"
                step="any"
                className="form-control"
                placeholder={t("amountLabel")}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="col-12">
              <input
                aria-label={t("descriptionCol")}
                type="text"
                className="form-control"
                placeholder={t("descriptionPlaceholder")}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>
        ) : (
          <div className="row g-3 mb-3">
            <div className="col-12 col-sm-6">
              <select
                aria-label={t("fuelTypeLabel")}
                className="form-select"
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value as FuelType | "")}
              >
                <option value="">{t("fuelTypeNone")}</option>
                {FUEL_TYPES.map((ft) => (
                  <option key={ft} value={ft}>
                    {getFuelTypeLabel(ft)}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-sm-6">
              <input
                aria-label={t("stationLabel")}
                type="text"
                className="form-control"
                placeholder={t("stationPlaceholder")}
                value={station}
                onChange={(e) => setStation(e.target.value)}
              />
            </div>
            <div className="col-12">
              <div className="form-check">
                <input
                  id="sicarlog-wh-full-tank"
                  type="checkbox"
                  className="form-check-input"
                  checked={fullTank}
                  onChange={(e) => setFullTank(e.target.checked)}
                />
                <label
                  htmlFor="sicarlog-wh-full-tank"
                  className="form-check-label"
                >
                  {t("fullTankLabel")}
                </label>
              </div>
            </div>
          </div>
        )}

        <FormActions
          cancelHref={backHref}
          submitLabel={t("createWebhook")}
          disabled={!isValid}
          submitting={submitting}
        />
      </form>
    </section>
  );
}
