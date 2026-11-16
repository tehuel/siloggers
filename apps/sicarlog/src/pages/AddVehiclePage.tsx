import React, { useState } from "react";
import type { SaveVehicleInput, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import {
  CONSUMPTION_UNITS,
  getVehicleUnits,
  type ConsumptionUnit,
} from "../types.ts";
import { PageHeader } from "../components/PageHeader.tsx";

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
  const isEdit = Boolean(initialVehicle);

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
        actionHref={
          initialVehicle ? "#vehicles" : hasVehicles ? "#stats" : undefined
        }
        actionLabel={initialVehicle || hasVehicles ? t("cancel") : undefined}
        actionVariant="cancel"
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="row g-3 mb-3">
          <div className={isEdit ? "col-12" : "col-12 col-sm-6"}>
            <label className="form-label small text-body-secondary">
              {t("vehicleNameLabel")}
            </label>
            <input
              type="text"
              name="name"
              className="form-control"
              placeholder={t("vehicleNamePlaceholder")}
              defaultValue={initialVehicle?.name ?? ""}
              required
            />
          </div>
          {!isEdit && (
            <div className="col-12 col-sm-6">
              <label className="form-label small text-body-secondary">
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
        <div className="text-end">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {t("saveVehicle")}
          </button>
        </div>
      </form>
    </section>
  );
}
