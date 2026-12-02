import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ConfirmModal, Icon } from "@siloggers/core/ui";
import {
  deleteWebhook,
  localDb,
  type VehicleRecord,
  type WebhookRecord,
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
import { WebhookFormModal } from "../components/WebhookFormModal.tsx";

interface WebhooksPageProps {
  vehicle: VehicleRecord | undefined;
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

export function WebhooksPage({ vehicle, onToast }: WebhooksPageProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WebhookRecord | null>(null);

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

  if (!vehicle) {
    return (
      <div className="card border-0 bg-body rounded-3 p-4 text-center">
        <a href="#/vehicles" className="btn btn-outline-secondary btn-sm">
          {t("backAction")}
        </a>
      </div>
    );
  }

  const handleCopy = async (token: string) => {
    await navigator.clipboard.writeText(buildWebhookUrl(token));
    onToast(t("linkCopied"));
  };

  return (
    <section>
      <div className="mb-4">
        <a
          href="#/vehicles"
          className="btn btn-link btn-sm text-body-secondary text-decoration-none p-0 mb-2 d-inline-block"
        >
          {t("backAction")}
        </a>
        <h1 className="h4 mb-0 fw-semibold">{vehicle.name}</h1>
      </div>

      <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
        <h2 className="h6 mb-0 fw-medium text-body-secondary">
          {t("webhooks")}
        </h2>
        <button
          type="button"
          className="btn btn-primary btn-sm d-flex align-items-center gap-1"
          onClick={() => setCreateOpen(true)}
        >
          <Icon name="plus-lg" />
          <span>{t("newWebhook")}</span>
        </button>
      </div>

      {webhooks.length === 0 ? (
        <div className="card text-center text-body-secondary py-5 border-0 rounded-3 bg-body">
          <div className="d-flex flex-column align-items-center">
            <Icon
              name="link-45deg"
              className="fs-1 d-block mb-2 text-body-tertiary mx-auto"
            />
            <p className="small mb-0">{t("noWebhooks")}</p>
          </div>
        </div>
      ) : (
        <>
          <div className="card border-0 bg-body rounded-3">
            <div className="card-body p-3">
              <ul className="list-group list-group-flush">
                {webhooks.map((wh) => (
                  <li
                    key={wh.id}
                    className="list-group-item border-0 px-0 py-3 d-flex justify-content-between align-items-center gap-3"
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

                    <div className="d-inline-flex align-items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        className="btn btn-link btn-sm text-body-secondary p-1 text-decoration-none lh-1"
                        title={t("copyLink")}
                        aria-label={t("copyLink")}
                        onClick={() => void handleCopy(wh.token)}
                      >
                        <Icon name="clipboard" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-link btn-sm link-danger p-1 text-decoration-none lh-1"
                        title={t("deleteWebhook")}
                        aria-label={t("deleteWebhook")}
                        onClick={() => setDeleteTarget(wh)}
                      >
                        <Icon name="trash3" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="text-body-secondary small mt-2 mb-0 text-end">
            {t("webhooksCount", webhooks.length)}
          </p>
        </>
      )}

      <WebhookFormModal
        vehicle={vehicle}
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onToast={onToast}
      />

      <ConfirmModal
        open={deleteTarget !== null}
        question={
          deleteTarget ? t("confirmDeleteWebhook", deleteTarget.label) : ""
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteWebhook(deleteTarget.id);
          onToast(t("webhookDeletedToast"));
        }}
      />
    </section>
  );
}
