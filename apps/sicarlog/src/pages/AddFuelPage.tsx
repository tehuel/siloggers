import React, { useState } from "react";
import type { RefillRecord, SaveRefillInput, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { getVehicleUnits, todayISO } from "../types.ts";
import { PageHeader } from "../components/PageHeader.tsx";

interface AddFuelPageProps {
  vehicle: VehicleRecord;
  initialLog?: RefillRecord;
  onSaveRefill: (input: SaveRefillInput, id?: string) => Promise<void>;
}

export function AddFuelPage({
  vehicle,
  initialLog,
  onSaveRefill,
}: AddFuelPageProps) {
  const [submitting, setSubmitting] = useState(false);
  const units = getVehicleUnits(vehicle.consumption_unit);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    const fd = new FormData(e.currentTarget);
    const odometer = Number(fd.get("odometer"));
    const volume = Number(fd.get("volume"));
    const totalCost = Number(fd.get("totalCost"));
    if (!odometer || !volume || Number.isNaN(totalCost)) return;

    setSubmitting(true);
    try {
      await onSaveRefill(
        {
          vehicle_id: vehicle.id,
          date: String(fd.get("date") || "") || todayISO(),
          odometer,
          volume,
          total_cost: totalCost,
          full_tank: fd.get("fullTank") === "on",
          notes: String(fd.get("notes") || "").trim() || null,
        },
        initialLog?.id
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <PageHeader
        title={initialLog ? t("editFuelTitle") : t("newFuelTitle")}
        actionHref={initialLog ? "#fuel" : "#stats"}
        actionLabel={t("cancel")}
        actionVariant="cancel"
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="row g-3 mb-3">
          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("dateLabel")}
            </label>
            <input
              type="date"
              name="date"
              className="form-control"
              defaultValue={initialLog?.date ?? todayISO()}
              required
            />
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("odometerUnitLabel", units.distance)}
            </label>
            <input
              type="number"
              name="odometer"
              step="1"
              className="form-control"
              placeholder="45200"
              defaultValue={initialLog?.odometer}
              required
            />
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("volumeWithUnitLabel", units.volume)}
            </label>
            <input
              type="number"
              name="volume"
              step="0.01"
              className="form-control"
              placeholder="42.5"
              defaultValue={initialLog?.volume}
              required
            />
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("totalCostLabel", vehicle.currency || "$")}
            </label>
            <input
              type="number"
              name="totalCost"
              step="0.01"
              className="form-control"
              placeholder="64.50"
              defaultValue={initialLog?.total_cost}
              required
            />
          </div>
        </div>
        <div className="mb-3">
          <input
            type="text"
            name="notes"
            className="form-control"
            placeholder={t("notesOptionalPlaceholder")}
            defaultValue={initialLog?.notes ?? ""}
          />
        </div>
        <div className="d-flex justify-content-between align-items-center">
          <div className="form-check form-switch mb-0">
            <input
              type="checkbox"
              name="fullTank"
              className="form-check-input"
              id="fuelFullTank"
              defaultChecked={initialLog ? initialLog.full_tank === 1 : true}
            />
            <label className="form-check-label small" htmlFor="fuelFullTank">
              {t("fullTankLabel")}
            </label>
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {t("saveFuel")}
          </button>
        </div>
      </form>
    </section>
  );
}
