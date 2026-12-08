import React from "react";
import { ColorDot, Icon, ResourceActions } from "@siloggers/core/ui";
import type { VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";

interface VehicleItemProps {
  vehicle: VehicleRecord;
  isActive: boolean;
  isShared?: boolean;
  onSelect: (id: string) => void;
  onRemove: (vehicle: VehicleRecord) => void;
}

export function VehicleItem({
  vehicle,
  isActive,
  isShared = false,
  onSelect,
  onRemove,
}: VehicleItemProps) {
  return (
    <li className="list-group-item border-0 p-3 d-flex justify-content-between align-items-center gap-3">
      <div
        role="button"
        className="d-flex align-items-center gap-3 flex-grow-1 min-w-0"
        onClick={() => onSelect(vehicle.id)}
      >
        <input
          type="radio"
          name="active-vehicle"
          className="form-check-input m-0 flex-shrink-0"
          checked={isActive}
          aria-label={t("activeBadge")}
          title={t("activeBadge")}
          onChange={() => onSelect(vehicle.id)}
          onClick={(e) => e.stopPropagation()}
        />
        <div className="min-w-0">
          <div className="d-flex align-items-center gap-2">
            <ColorDot color={vehicle.color} />
            <strong className="text-truncate">{vehicle.name}</strong>
            {isShared && (
              <span
                className="text-body-secondary lh-1 flex-shrink-0"
                title={t("sharedBadge")}
              >
                <Icon name="people" />
              </span>
            )}
          </div>
          <small className="text-body-secondary">
            {vehicle.consumption_unit}
          </small>
        </div>
      </div>
      <ResourceActions
        integrationsHref={`#/vehicles/${encodeURIComponent(vehicle.id)}/integrations`}
        editHref={`#/vehicles/${encodeURIComponent(vehicle.id)}/edit`}
        onDelete={() => onRemove(vehicle)}
      />
    </li>
  );
}
