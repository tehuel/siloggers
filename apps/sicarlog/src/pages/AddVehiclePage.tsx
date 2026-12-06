import React, { useState } from "react";
import { ColorPicker, PageHeader } from "@siloggers/core/ui";
import type { SaveVehicleInput, VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import {
  CONSUMPTION_UNITS,
  getVehicleUnits,
  type ConsumptionUnit,
} from "../types.ts";

interface AddVehiclePageProps {
  hasVehicles: boolean;
  initialVehicle?: VehicleRecord;
  onSaveVehicle: (input: SaveVehicleInput, id?: string) => Promise<void>;
}

export function AddVehiclePage({
  hasVehicles,
  initialVehicle,
  onSaveVehicle,
}: AddVehiclePageProps) {
  const [submitting, setSubmitting] = useState(false);
  const [color, setColor] = useState<string | null>(
    initialVehicle?.color ?? null
  );
  const isEdit = Boolean(initialVehicle);
  const cancelHref = initialVehicle
    ? "#/vehicles"
    : hasVehicles
      ? "#/"
      : undefined;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    if (!name) return;

    setSubmitting(true);
    try {
      await onSaveVehicle(
        {
          name,
          color,
          ...(isEdit
            ? {}
            : {
                consumption_unit:
                  (fd.get("consumptionUnit") as ConsumptionUnit) || "L/100km",
              }),
        },
        initialVehicle?.id
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <PageHeader
        title={initialVehicle ? t("editVehicleTitle") : t("newVehicleTitle")}
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="row g-3 mb-3">
          <div className={isEdit ? "col-12" : "col-12 col-sm-6"}>
            <label className="form-label small fw-medium">
              {t("vehicleNameLabel")}
            </label>
            <input
              type="text"
              name="name"
              className="form-control"
              placeholder={t("vehicleNamePlaceholder")}
              defaultValue={initialVehicle?.name ?? ""}
              autoFocus
              required
            />
          </div>
          {!isEdit && (
            <div className="col-12 col-sm-6">
              <label className="form-label small fw-medium">
                {t("consumptionUnitLabel")}
              </label>
              <select
                name="consumptionUnit"
                className="form-select"
                defaultValue="L/100km"
              >
                {CONSUMPTION_UNITS.map((unit) => {
                  const { distance, volume } = getVehicleUnits(unit);
                  return (
                    <option key={unit} value={unit}>
                      {`${distance}, ${volume} (${unit})`}
                    </option>
                  );
                })}
              </select>
            </div>
          )}
        </div>
        <ColorPicker value={color} onChange={setColor} name="vehicleColor" />
        <div className="d-flex justify-content-end align-items-center gap-2">
          {cancelHref && (
            <a
              href={cancelHref}
              className="btn btn-link text-secondary text-decoration-none"
            >
              {t("cancel")}
            </a>
          )}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {t("saveAction")}
          </button>
        </div>
      </form>
    </section>
  );
}
