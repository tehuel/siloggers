import React, { useRef, useState } from "react";
import { useClickOutside, useEscapeKey } from "@siloggers/core/hooks";
import { ColorDot } from "@siloggers/core/ui";
import type { VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";

interface VehicleDropdownProps {
  vehicles: readonly VehicleRecord[];
  activeVehicle?: VehicleRecord;
  onSelect: (id: string) => void;
}

export function VehicleDropdown({
  vehicles,
  activeVehicle,
  onSelect,
}: VehicleDropdownProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useClickOutside(menuRef, open, () => setOpen(false));
  useEscapeKey(open, () => setOpen(false));

  if (vehicles.length === 0) return null;

  if (vehicles.length === 1) {
    return (
      <a
        href="#/vehicles"
        className="btn btn-sm btn-link text-decoration-none text-body-secondary px-2 d-inline-flex align-items-center gap-2"
        title={t("manageVehicles")}
      >
        <ColorDot color={activeVehicle?.color} />
        <span>{activeVehicle ? activeVehicle.name : t("vehicleFallback")}</span>
      </a>
    );
  }

  return (
    <div className="btn-group" ref={menuRef}>
      <a
        href="#/vehicles"
        className="btn btn-sm btn-link text-decoration-none text-body-secondary ps-2 pe-1 d-inline-flex align-items-center gap-2"
        title={t("manageVehicles")}
        onClick={() => setOpen(false)}
      >
        <ColorDot color={activeVehicle?.color} />
        <span>{activeVehicle ? activeVehicle.name : t("vehicleFallback")}</span>
      </a>
      <button
        type="button"
        className="btn btn-sm btn-link text-decoration-none text-body-secondary dropdown-toggle dropdown-toggle-split"
        aria-expanded={open}
        aria-label={t("switchVehicle")}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="visually-hidden">{t("switchVehicle")}</span>
      </button>

      {open && (
        <ul
          className="dropdown-menu dropdown-menu-end show shadow-sm border mt-2"
          data-bs-popper="static"
        >
          {vehicles.map((v) => (
            <li key={v.id}>
              <button
                type="button"
                className="dropdown-item d-flex justify-content-between align-items-center gap-3"
                onClick={() => {
                  onSelect(v.id);
                  setOpen(false);
                }}
              >
                <span className="d-inline-flex align-items-center gap-2">
                  <ColorDot color={v.color} />
                  <span>{v.name}</span>
                </span>
                {v.id === activeVehicle?.id && <span>✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
