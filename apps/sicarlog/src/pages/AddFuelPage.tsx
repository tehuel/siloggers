import React, { useRef, useState } from "react";
import { toLocalDatetimeInputValue } from "@siloggers/core/sync";
import { PageHeader } from "@siloggers/core/ui";
import type { RefillRecord, SaveRefillInput, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import {
  FUEL_TYPES,
  getFuelTypeLabel,
  getVehicleUnits,
  type FuelType,
} from "../types.ts";

type PricingField = "volume" | "pricePerUnit" | "totalCost";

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
  const [showOptional, setShowOptional] = useState(() =>
    Boolean(initialLog?.fuel_type || initialLog?.station || initialLog?.notes)
  );
  const units = getVehicleUnits(vehicle.consumption_unit);

  const [volume, setVolume] = useState(() =>
    initialLog ? String(initialLog.volume) : ""
  );
  const [totalCost, setTotalCost] = useState(() =>
    initialLog ? String(initialLog.total_cost) : ""
  );
  const [pricePerUnit, setPricePerUnit] = useState(() =>
    initialLog && initialLog.volume > 0
      ? (initialLog.total_cost / initialLog.volume).toFixed(2)
      : ""
  );
  const editedRef = useRef<PricingField[]>(
    initialLog ? ["volume", "totalCost"] : []
  );

  const handlePricingChange = (field: PricingField, raw: string) => {
    const nextValues = {
      volume: field === "volume" ? raw : volume,
      pricePerUnit: field === "pricePerUnit" ? raw : pricePerUnit,
      totalCost: field === "totalCost" ? raw : totalCost,
    };

    if (field === "volume") setVolume(raw);
    else if (field === "pricePerUnit") setPricePerUnit(raw);
    else setTotalCost(raw);

    const recent = [
      ...editedRef.current.filter((f) => f !== field),
      field,
    ].slice(-2);
    editedRef.current = recent;

    if (recent.length < 2) return;

    const v = Number(nextValues.volume);
    const p = Number(nextValues.pricePerUnit);
    const c = Number(nextValues.totalCost);

    if (!recent.includes("totalCost") && v > 0 && p > 0) {
      setTotalCost((v * p).toFixed(2));
    } else if (!recent.includes("pricePerUnit") && v > 0 && c > 0) {
      setPricePerUnit((c / v).toFixed(2));
    } else if (!recent.includes("volume") && p > 0 && c > 0) {
      setVolume((c / p).toFixed(2));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    const fd = new FormData(e.currentTarget);
    const odometer = Number(fd.get("odometer"));
    const parsedVolume = Number(volume);
    const parsedTotalCost = Number(totalCost);
    if (!odometer || !(parsedVolume > 0) || Number.isNaN(parsedTotalCost)) {
      return;
    }

    const rawDate = String(fd.get("date") || "").trim();
    const parsedDate = rawDate ? new Date(rawDate) : new Date();
    const isoDate = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const rawFuelType = String(fd.get("fuelType") || "").trim();

    setSubmitting(true);
    try {
      await onSaveRefill(
        {
          vehicle_id: vehicle.id,
          date: isoDate,
          odometer,
          volume: parsedVolume,
          total_cost: parsedTotalCost,
          full_tank: fd.get("fullTank") === "on",
          fuel_type: rawFuelType ? (rawFuelType as FuelType) : null,
          station: String(fd.get("station") || "").trim() || null,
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
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="row g-3 mb-3">
          <div className="col-12 col-sm-6">
            <label className="form-label small fw-medium">
              {t("odometerLabel")}
            </label>
            <div className="input-group">
              <input
                type="number"
                name="odometer"
                step="1"
                className="form-control"
                placeholder="45200"
                defaultValue={initialLog?.odometer}
                autoFocus
                required
              />
              <span className="input-group-text text-body-secondary">
                {units.distance}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label small fw-medium">
              {t("dateTimeLabel")}
            </label>
            <input
              type="datetime-local"
              name="date"
              className="form-control"
              defaultValue={toLocalDatetimeInputValue(initialLog?.date)}
              required
            />
          </div>
          <div className="col-12 col-sm-4">
            <label className="form-label small fw-medium">
              {t("volumeLabel")}
            </label>
            <div className="input-group">
              <input
                type="number"
                name="volume"
                step="0.01"
                className="form-control"
                placeholder="42.5"
                value={volume}
                onChange={(e) => handlePricingChange("volume", e.target.value)}
                required
              />
              <span className="input-group-text text-body-secondary">
                {units.volume}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-4">
            <label className="form-label small fw-medium">
              {t("unitPriceLabel")}
            </label>
            <div className="input-group">
              <input
                type="number"
                name="pricePerUnit"
                step="0.01"
                className="form-control"
                placeholder="1500.00"
                value={pricePerUnit}
                onChange={(e) =>
                  handlePricingChange("pricePerUnit", e.target.value)
                }
                required
              />
              <span className="input-group-text text-body-secondary">
                {`$/${units.volume}`}
              </span>
            </div>
          </div>
          <div className="col-12 col-sm-4">
            <label className="form-label small fw-medium">
              {t("totalCostLabel")}
            </label>
            <div className="input-group">
              <input
                type="number"
                name="totalCost"
                step="0.01"
                className="form-control"
                placeholder="63750.00"
                value={totalCost}
                onChange={(e) =>
                  handlePricingChange("totalCost", e.target.value)
                }
                required
              />
              <span className="input-group-text text-body-secondary">$</span>
            </div>
          </div>
        </div>

        <div className="mb-3">
          <button
            type="button"
            className="btn btn-link btn-sm text-body-secondary text-decoration-none p-0"
            aria-expanded={showOptional}
            onClick={() => setShowOptional((prev) => !prev)}
          >
            {`${showOptional ? "−" : "+"} ${t("detailsToggle")}`}
          </button>
        </div>

        <div className={showOptional ? "row g-3 mb-3" : "d-none"}>
          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("fuelTypeLabel")}
            </label>
            <select
              name="fuelType"
              className="form-select"
              defaultValue={initialLog?.fuel_type ?? ""}
            >
              <option value="">{t("fuelTypeNone")}</option>
              {FUEL_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {getFuelTypeLabel(ft)}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("stationLabel")}
            </label>
            <input
              type="text"
              name="station"
              className="form-control"
              placeholder={t("stationPlaceholder")}
              defaultValue={initialLog?.station ?? ""}
            />
          </div>
          <div className="col-12">
            <label className="form-label small text-body-secondary">
              {t("notesLabel")}
            </label>
            <textarea
              name="notes"
              rows={2}
              className="form-control"
              placeholder={t("notesOptionalPlaceholder")}
              defaultValue={initialLog?.notes ?? ""}
            />
          </div>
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
          <div className="d-flex align-items-center gap-2">
            <a
              href={initialLog ? "#/fuel" : "#/"}
              className="btn btn-link text-secondary text-decoration-none"
            >
              {t("cancel")}
            </a>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {t("saveAction")}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
