import React, { useState } from "react";
import type { SaveVehicleInput, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import {
  CONSUMPTION_UNITS,
  type ConsumptionUnit,
  type DistanceUnit,
  type VolumeUnit,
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
                distance_unit:
                  (fd.get("distanceUnit") as DistanceUnit) === "mi"
                    ? "mi"
                    : "km",
                volume_unit:
                  (fd.get("volumeUnit") as VolumeUnit) === "gal" ? "gal" : "L",
                consumption_unit: CONSUMPTION_UNITS.includes(
                  fd.get("consumptionUnit") as ConsumptionUnit
                )
                  ? (fd.get("consumptionUnit") as ConsumptionUnit)
                  : "L/100km",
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
        <div className="mb-3">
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
        <div className="row g-2 mb-3">
          <div className="col-5">
            <input
              type="text"
              name="make"
              className="form-control"
              placeholder={t("makePlaceholder")}
              defaultValue={initialVehicle?.make ?? ""}
            />
          </div>
          <div className="col-4">
            <input
              type="text"
              name="model"
              className="form-control"
              placeholder={t("modelPlaceholder")}
              defaultValue={initialVehicle?.model ?? ""}
            />
          </div>
          <div className="col-3">
            <input
              type="number"
              name="year"
              className="form-control"
              placeholder={t("yearPlaceholder")}
              defaultValue={
                initialVehicle
                  ? (initialVehicle.year ?? "")
                  : String(new Date().getFullYear())
              }
            />
          </div>
        </div>
        {!isEdit && (
          <div className="row g-2 mb-3">
            <div className="col-6 col-sm-3">
              <label className="form-label small text-body-secondary">
                {t("distanceUnitLabel")}
              </label>
              <select
                name="distanceUnit"
                className="form-select"
                defaultValue="km"
              >
                <option value="km">km</option>
                <option value="mi">mi</option>
              </select>
            </div>
            <div className="col-6 col-sm-3">
              <label className="form-label small text-body-secondary">
                {t("volumeUnitLabel")}
              </label>
              <select
                name="volumeUnit"
                className="form-select"
                defaultValue="L"
              >
                <option value="L">{t("volumeUnitLiters")}</option>
                <option value="gal">{t("volumeUnitGallons")}</option>
              </select>
            </div>
            <div className="col-6 col-sm-3">
              <label className="form-label small text-body-secondary">
                {t("consumptionUnitLabel")}
              </label>
              <select
                name="consumptionUnit"
                className="form-select"
                defaultValue="L/100km"
              >
                {CONSUMPTION_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-6 col-sm-3">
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
          </div>
        )}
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
