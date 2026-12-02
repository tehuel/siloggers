import React from "react";
import { Icon } from "@siloggers/core/ui";
import type { VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";

interface VehicleItemProps {
  vehicle: VehicleRecord;
  isActive: boolean;
  onSelect: (id: string) => void;
  onWebhooks: (vehicle: VehicleRecord) => void;
  onRemove: (vehicle: VehicleRecord) => void;
}

export function VehicleItem({
  vehicle,
  isActive,
  onSelect,
  onWebhooks,
  onRemove,
}: VehicleItemProps) {
  return (
    <li className="list-group-item border-0 px-0 py-3 d-flex justify-content-between align-items-center gap-3">
      <div
        role="button"
        className="flex-grow-1 min-w-0"
        onClick={() => onSelect(vehicle.id)}
      >
        <div className="d-flex align-items-center gap-2">
          <strong className="text-truncate">{vehicle.name}</strong>
          {isActive && (
            <span className="badge text-bg-primary fw-normal">
              {t("activeBadge")}
            </span>
          )}
        </div>
        <small className="text-body-secondary">
          {vehicle.consumption_unit}
        </small>
      </div>
      <div className="d-inline-flex align-items-center gap-1 flex-shrink-0">
        <button
          type="button"
          className="btn btn-link btn-sm text-body-secondary p-1 text-decoration-none lh-1 d-inline-flex align-items-center gap-1"
          title={t("webhooks")}
          aria-label={t("webhooks")}
          onClick={() => onWebhooks(vehicle)}
        >
          <Icon name="link-45deg" />
          <span className="d-none d-sm-inline">{t("webhooks")}</span>
        </button>
        <a
          href={`#/vehicles/${encodeURIComponent(vehicle.id)}/edit`}
          className="btn btn-link btn-sm text-body-secondary p-1 text-decoration-none lh-1"
          title={t("editAction")}
          aria-label={t("editAction")}
        >
          <Icon name="pencil" />
        </a>
        <button
          type="button"
          className="btn btn-link btn-sm link-danger p-1 text-decoration-none lh-1"
          title={t("deleteAction")}
          aria-label={t("deleteAction")}
          onClick={() => onRemove(vehicle)}
        >
          <Icon name="trash3" />
        </button>
      </div>
    </li>
  );
}
