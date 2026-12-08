import React from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  EmptyState,
  IntegrationSection,
  MembersSection,
  ResourceBreadcrumb,
  type IntegrationLinkItem,
} from "@siloggers/core/ui";
import {
  addVehicleMember,
  deleteWebhook,
  localDb,
  removeVehicleMember,
  type VehicleMemberRecord,
  type VehicleRecord,
  type WebhookRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import {
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  formatCurrency,
  getExpenseCategoryLabel,
  getFuelTypeLabel,
  type ExpenseCategory,
  type FuelType,
} from "../types.ts";

function summarizeWebhook(wh: WebhookRecord): string {
  const targetLabel =
    wh.target === "refill" ? t("fuelHeading") : t("expensesHeading");
  const parts: string[] = [targetLabel];
  if (!wh.defaults_json) return targetLabel;
  try {
    const defaults = JSON.parse(wh.defaults_json) as Record<string, unknown>;
    if (wh.target === "refill") {
      if (
        typeof defaults.fuel_type === "string" &&
        FUEL_TYPES.includes(defaults.fuel_type as FuelType)
      ) {
        parts.push(getFuelTypeLabel(defaults.fuel_type as FuelType));
      }
      if (typeof defaults.station === "string" && defaults.station) {
        parts.push(defaults.station);
      }
    } else {
      if (
        typeof defaults.category === "string" &&
        EXPENSE_CATEGORIES.includes(defaults.category as ExpenseCategory)
      ) {
        parts.push(getExpenseCategoryLabel(defaults.category as ExpenseCategory));
      }
      if (
        typeof defaults.amount === "number" &&
        Number.isFinite(defaults.amount)
      ) {
        parts.push(formatCurrency(defaults.amount));
      }
      if (typeof defaults.description === "string" && defaults.description) {
        parts.push(defaults.description);
      }
    }
  } catch {
    // Ignore malformed defaults JSON
  }
  return parts.join(" · ");
}

interface VehicleIntegrationsPageProps {
  vehicle?: VehicleRecord;
  onToast: (message: string) => void;
}

export function VehicleIntegrationsPage({
  vehicle,
  onToast,
}: VehicleIntegrationsPageProps) {
  const vehicleId = vehicle?.id ?? "";

  const members = useLiveQuery(
    async () => {
      if (!vehicleId) return [] as VehicleMemberRecord[];
      const rows = await localDb.vehicle_members
        .where("vehicle_id")
        .equals(vehicleId)
        .filter((m) => m.deleted === 0)
        .toArray();
      rows.sort((a, b) => a.member_id.localeCompare(b.member_id));
      return rows;
    },
    [vehicleId],
    [] as VehicleMemberRecord[]
  );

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
      <EmptyState
        description={t("vehicleNotFound")}
        action={
          <a href="#/vehicles" className="btn btn-outline-secondary btn-sm">
            {t("backToVehicles")}
          </a>
        }
      />
    );
  }

  const encodedId = encodeURIComponent(vehicle.id);
  const origin = window.location.origin;

  const webhookItems: IntegrationLinkItem[] = webhooks.map((wh) => ({
    id: wh.id,
    label: wh.label,
    urls: [
      {
        format: t("urlLabel"),
        url: `${origin}/api/hooks/${wh.token}`,
        copyLabel: t("copyLink"),
      },
    ],
    summary: summarizeWebhook(wh),
    synced: wh.synced,
  }));

  return (
    <section>
      <ResourceBreadcrumb
        name={vehicle.name}
        href="#/vehicles"
        color={vehicle.color}
        section={t("integrations")}
      />

      <MembersSection
        description={t("vehicleMembersDescription")}
        owner={vehicle.user_id}
        members={members}
        onAdd={(username) =>
          addVehicleMember(vehicle.id, username).then(() => undefined)
        }
        onRemove={(username) => removeVehicleMember(vehicle.id, username)}
        onToast={onToast}
      />

      <IntegrationSection
        title={t("webhooks")}
        description={t("webhooksDescription")}
        createHref={`#/vehicles/${encodedId}/webhooks/new`}
        createLabel={t("newWebhook")}
        emptyText={t("noWebhooks")}
        deleteLabel={t("deleteWebhook")}
        confirmDelete={(label) => t("confirmDeleteWebhook", label)}
        deletedToast={t("webhookDeletedToast")}
        items={webhookItems}
        onDelete={deleteWebhook}
        onToast={onToast}
      />
    </section>
  );
}
