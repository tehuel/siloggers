import React, { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Icon, Modal, ModalSubmitButton } from "@siloggers/core/ui";
import {
  createWebhook,
  deleteWebhook,
  localDb,
  type VehicleRecord,
  type WebhookRecord,
  type WebhookTarget,
} from "../db.ts";
import { t } from "../i18n/es.ts";
import {
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  formatCurrency,
  getExpenseCategoryLabel,
  getFuelTypeLabel,
  type ExpenseCategory,
  type FuelType,
} from "../types.ts";

interface WebhooksModalProps {
  vehicle: VehicleRecord | null;
  onClose: () => void;
  onToast: (message: string) => void;
}

function buildWebhookUrl(token: string): string {
  return `${window.location.origin}/api/hooks/${token}`;
}

function summarizeDefaults(wh: WebhookRecord): string {
  const parts: string[] = [
    wh.target === "expense"
      ? t("webhookTargetExpense")
      : t("webhookTargetRefill"),
  ];
  if (!wh.defaults_json) return parts.join(" · ");

  try {
    const defaults = JSON.parse(wh.defaults_json) as Record<string, unknown>;
    if (wh.target === "expense") {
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
    } else {
      if (
        typeof defaults.fuel_type === "string" &&
        FUEL_TYPES.includes(defaults.fuel_type as FuelType)
      ) {
        parts.push(getFuelTypeLabel(defaults.fuel_type as FuelType));
      }
      if (typeof defaults.station === "string" && defaults.station) {
        parts.push(defaults.station);
      }
    }
  } catch {
    // Ignore malformed JSON
  }

  return parts.join(" · ");
}

export function WebhooksModal({
  vehicle,
  onClose,
  onToast,
}: WebhooksModalProps) {
  const [label, setLabel] = useState("");
  const [target, setTarget] = useState<WebhookTarget>("expense");
  const [category, setCategory] = useState<ExpenseCategory | "">("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [fuelType, setFuelType] = useState<FuelType | "">("");
  const [station, setStation] = useState("");
  const [fullTank, setFullTank] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const vehicleId = vehicle?.id ?? "";

  const webhooks = useLiveQuery(
    async () => {
      if (!vehicleId) return [] as WebhookRecord[];
      const rows = await localDb.webhooks
        .where("vehicle_id")
        .equals(vehicleId)
        .filter((w) => w.deleted === 0)
        .toArray();
      rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return rows;
    },
    [vehicleId],
    [] as WebhookRecord[]
  );

  const resetForm = () => {
    setLabel("");
    setTarget("expense");
    setCategory("");
    setAmount("");
    setDescription("");
    setFuelType("");
    setStation("");
    setFullTank(true);
  };

  useEffect(() => {
    if (!vehicle) return;
    resetForm();
  }, [vehicle]);

  const parsedAmount = amount.trim() === "" ? null : Number(amount.trim());
  const amountValid =
    target !== "expense" ||
    parsedAmount === null ||
    Number.isFinite(parsedAmount);
  const canSubmit =
    vehicle !== null && label.trim().length > 0 && amountValid && !submitting;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicle || !canSubmit) return;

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
      resetForm();
      onToast(t("webhookCreatedToast"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async (token: string) => {
    await navigator.clipboard.writeText(buildWebhookUrl(token));
    onToast(t("linkCopied"));
  };

  const handleDelete = async (id: string) => {
    await deleteWebhook(id);
    onToast(t("webhookDeletedToast"));
  };

  return (
    <Modal
      open={vehicle !== null}
      onClose={onClose}
      title={vehicle ? `${t("webhooks")} · ${vehicle.name}` : t("webhooks")}
    >
      <div className="modal-body p-4">
        {webhooks.length === 0 ? (
          <p className="text-body-secondary small mb-4">{t("noWebhooks")}</p>
        ) : (
          <div className="list-group list-group-flush mb-4 border rounded-3 overflow-hidden">
            {webhooks.map((wh) => (
              <div
                key={wh.id}
                className="list-group-item d-flex justify-content-between align-items-center gap-2 py-2 px-3"
              >
                <div className="min-w-0">
                  <div className="fw-medium text-truncate">{wh.label}</div>
                  <div className="text-body-secondary small text-truncate">
                    {summarizeDefaults(wh)}
                  </div>
                  {wh.synced === 0 && (
                    <div className="text-warning-emphasis small">
                      {t("pendingSync")}
                    </div>
                  )}
                </div>

                <div className="d-flex align-items-center gap-1 flex-shrink-0">
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-body-secondary text-decoration-none p-1"
                    title={t("copyLink")}
                    aria-label={t("copyLink")}
                    onClick={() => void handleCopy(wh.token)}
                  >
                    <Icon name="clipboard" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-link btn-sm link-danger text-decoration-none p-1"
                    title={t("deleteWebhook")}
                    aria-label={t("deleteWebhook")}
                    onClick={() => void handleDelete(wh.id)}
                  >
                    <Icon name="trash3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={(e) => void handleCreate(e)}>
          <div className="row g-2 mb-3">
            <div className="col-7">
              <label
                htmlFor="sicarlog-wh-label"
                className="form-label fw-medium small"
              >
                <span>{t("webhookLabel")}</span>
                <span className="text-danger ms-1">*</span>
              </label>
              <input
                id="sicarlog-wh-label"
                type="text"
                className="form-control form-control-sm"
                placeholder={t("webhookLabelPlaceholder")}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                required
              />
            </div>

            <div className="col-5">
              <label
                htmlFor="sicarlog-wh-target"
                className="form-label fw-medium small"
              >
                {t("webhookTargetLabel")}
              </label>
              <select
                id="sicarlog-wh-target"
                className="form-select form-select-sm"
                value={target}
                onChange={(e) => setTarget(e.target.value as WebhookTarget)}
              >
                <option value="expense">{t("webhookTargetExpense")}</option>
                <option value="refill">{t("webhookTargetRefill")}</option>
              </select>
            </div>
          </div>

          <p className="text-body-secondary small mb-2">
            {t("webhookDefaultsHeading")}
          </p>

          {target === "expense" ? (
            <div className="row g-2 mb-3">
              <div className="col-6">
                <select
                  aria-label={t("categoryLabel")}
                  className="form-select form-select-sm"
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
              <div className="col-6">
                <input
                  aria-label={t("amountLabel")}
                  type="number"
                  step="any"
                  className="form-control form-control-sm"
                  placeholder={t("amountLabel")}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="col-12">
                <input
                  aria-label={t("descriptionCol")}
                  type="text"
                  className="form-control form-control-sm"
                  placeholder={t("descriptionPlaceholder")}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="row g-2 mb-3">
              <div className="col-6">
                <select
                  aria-label={t("fuelTypeLabel")}
                  className="form-select form-select-sm"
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
              <div className="col-6">
                <input
                  aria-label={t("stationLabel")}
                  type="text"
                  className="form-control form-control-sm"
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
                    className="form-check-label small"
                  >
                    {t("fullTankLabel")}
                  </label>
                </div>
              </div>
            </div>
          )}

          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-link btn-sm text-secondary text-decoration-none"
              onClick={onClose}
            >
              {t("close")}
            </button>
            <ModalSubmitButton
              label={t("createWebhook")}
              submitting={submitting}
              disabled={!canSubmit}
              size="sm"
            />
          </div>
        </form>
      </div>
    </Modal>
  );
}
