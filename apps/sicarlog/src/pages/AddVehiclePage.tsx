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

    const yearRaw = Number(fd.get("year"));

    setSubmitting(true);
    try {
      await onSaveVehicle(
        {
          name,
          make: String(fd.get("make") || "").trim() || null,
          model: String(fd.get("model") || "").trim() || null,
          year: Number.isFinite(yearRaw) && yearRaw > 0 ? yearRaw : null,
          ...(isEdit
            ? {}
            : {
                consumption_unit:
                  (fd.get("consumptionUnit") as ConsumptionUnit) || "L/100km",
                currency: String(fd.get("currency") || "").trim() || "$",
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
          <div className="col-12 col-sm-6">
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
          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("yearLabel")}
            </label>
            <input
              type="number"
              name="year"
              className="form-control"
              placeholder={String(new Date().getFullYear())}
              defaultValue={
                initialVehicle
                  ? (initialVehicle.year ?? "")
                  : String(new Date().getFullYear())
              }
            />
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("makeLabel")}
            </label>
            <input
              type="text"
              name="make"
              className="form-control"
              placeholder={t("makePlaceholder")}
              defaultValue={initialVehicle?.make ?? ""}
            />
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("modelLabel")}
            </label>
            <input
              type="text"
              name="model"
              className="form-control"
              placeholder={t("modelPlaceholder")}
              defaultValue={initialVehicle?.model ?? ""}
            />
          </div>
          {!isEdit && (
            <>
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
              <div className="col-12 col-sm-6">
                <label className="form-label small text-body-secondary">
                  {t("currencyLabel")}
                </label>
                <input
                  type="text"
                  name="currency"
                  className="form-control"
                  placeholder="$"
                  defaultValue="$"
                />
              </div>
            </>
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
