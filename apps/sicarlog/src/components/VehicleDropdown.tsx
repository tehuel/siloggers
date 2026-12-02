import React, { useRef, useState } from "react";
import { useClickOutside, useEscapeKey } from "@siloggers/core/hooks";
import { Icon } from "@siloggers/core/ui";
import type { VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";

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

  return (
    <div className="dropdown" ref={menuRef}>
      <button
        className="btn btn-sm btn-link text-decoration-none text-body-secondary dropdown-toggle px-2"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        {activeVehicle ? activeVehicle.name : t("vehicleFallback")}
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
                <span>{v.name}</span>
                {v.id === activeVehicle?.id && <span>✓</span>}
              </button>
            </li>
          ))}
          <li>
            <hr className="dropdown-divider" />
          </li>
          <li>
            <a
              className="dropdown-item text-body-secondary"
              href="#/vehicles"
              onClick={() => setOpen(false)}
            >
              {t("manageVehicles")}
            </a>
          </li>
          <li>
            <a
              className="dropdown-item text-body-secondary d-flex align-items-center gap-2"
              href="#/vehicles/new"
              onClick={() => setOpen(false)}
            >
              <Icon name="plus-lg" />
              <span>{t("addVehicleAction")}</span>
            </a>
          </li>
        </ul>
      )}
    </div>
  );
}
