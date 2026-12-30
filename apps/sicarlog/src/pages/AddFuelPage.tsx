import React, { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { format, isValid, parseISO } from "date-fns";
import { FormActions, Icon, ResourceBreadcrumb } from "@siloggers/core/ui";
import {
  localDb,
  saveRefill,
  type RefillRecord,
  type VehicleRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import {
  FUEL_TYPES,
  getFuelTypeLabel,
  getVehicleUnits,
  type FuelType,
} from "../types.ts";

type PricingField = "volume" | "pricePerUnit" | "totalCost";

interface AddFuelPageProps {
  vehicle: VehicleRecord;
  editId?: string;
  onToast: (message: string) => void;
}

export function AddFuelPage({ vehicle, editId, onToast }: AddFuelPageProps) {
  const initialLog = useLiveQuery(
    async () => {
      if (!editId) return null;
      const found = await localDb.refills.get(editId);
      return found && found.deleted === 0 && found.vehicle_id === vehicle.id
        ? found
        : null;
    },
    [editId, vehicle.id],
    undefined
  );

  if (editId && initialLog === undefined) return null;

  return (
    <AddFuelForm
      key={initialLog?.id ?? "new-fuel"}
      vehicle={vehicle}
      initialLog={initialLog ?? undefined}
      onToast={onToast}
    />
  );
}

interface AddFuelFormProps {
  vehicle: VehicleRecord;
  initialLog?: RefillRecord;
  onToast: (message: string) => void;
}

function AddFuelForm({ vehicle, initialLog, onToast }: AddFuelFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [showOptional, setShowOptional] = useState(() =>
    Boolean(
      initialLog?.fuel_type ||
        initialLog?.station ||
        initialLog?.notes ||
        initialLog?.latitude != null ||
        initialLog?.longitude != null
    )
  );
  const [latitude, setLatitude] = useState(() =>
    initialLog?.latitude != null ? String(initialLog.latitude) : ""
  );
  const [longitude, setLongitude] = useState(() =>
    initialLog?.longitude != null ? String(initialLog.longitude) : ""
  );
  const [locating, setLocating] = useState(false);
  const [locationFailed, setLocationFailed] = useState(false);
  const canGeolocate =
    typeof navigator !== "undefined" && "geolocation" in navigator;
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

  const handleUseCurrentLocation = () => {
    if (!canGeolocate || locating) return;
    setLocating(true);
    setLocationFailed(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocating(false);
      },
      () => {
        setLocationFailed(true);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    );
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

    const latTrimmed = latitude.trim();
    const lngTrimmed = longitude.trim();
    let parsedLat: number | null = null;
    let parsedLng: number | null = null;
    if (latTrimmed || lngTrimmed) {
      if (!latTrimmed || !lngTrimmed) return;
      parsedLat = Number(latTrimmed);
      parsedLng = Number(lngTrimmed);
      if (
        !Number.isFinite(parsedLat) ||
        !Number.isFinite(parsedLng) ||
        parsedLat < -90 ||
        parsedLat > 90 ||
        parsedLng < -180 ||
        parsedLng > 180
      ) {
        return;
      }
    }

    const rawDate = String(fd.get("date") || "").trim();
    const parsedDate = rawDate ? parseISO(rawDate) : new Date();
    const isoDate = isValid(parsedDate)
      ? parsedDate.toISOString()
      : new Date().toISOString();

    const rawFuelType = String(fd.get("fuelType") || "").trim();

    setSubmitting(true);
    try {
      await saveRefill(
        {
          vehicle_id: vehicle.id,
          date: isoDate,
          odometer,
          volume: parsedVolume,
          total_cost: parsedTotalCost,
          full_tank: fd.get("fullTank") === "on",
          missed: fd.get("missed") === "on",
          fuel_type: rawFuelType ? (rawFuelType as FuelType) : null,
          station: String(fd.get("station") || "").trim() || null,
          latitude: parsedLat,
          longitude: parsedLng,
          notes: String(fd.get("notes") || "").trim() || null,
        },
        initialLog?.id
      );
      onToast(t("refillSavedToast"));
      window.location.hash = "#/fuel";
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <ResourceBreadcrumb
        name={t("fuelHeading")}
        href="#/fuel"
        section={initialLog ? t("editFuelTitle") : t("newFuelTitle")}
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
              defaultValue={(() => {
                const parsed = initialLog?.date
                  ? parseISO(initialLog.date)
                  : new Date();
                return format(
                  isValid(parsed) ? parsed : new Date(),
                  "yyyy-MM-dd'T'HH:mm"
                );
              })()}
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
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label className="form-label small text-body-secondary mb-0">
                {t("locationLabel")}
              </label>
              <div className="d-inline-flex align-items-center gap-2">
                {canGeolocate && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-decoration-none p-0 d-inline-flex align-items-center gap-1"
                    disabled={locating}
                    onClick={handleUseCurrentLocation}
                  >
                    <Icon name="geo-alt" />
                    <span>
                      {locating
                        ? t("locatingLabel")
                        : t("useCurrentLocation")}
                    </span>
                  </button>
                )}
                {(latitude || longitude) && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-body-secondary text-decoration-none p-0"
                    onClick={() => {
                      setLatitude("");
                      setLongitude("");
                      setLocationFailed(false);
                    }}
                  >
                    {t("clearLocation")}
                  </button>
                )}
              </div>
            </div>
            <div className="row g-2">
              <div className="col-6">
                <input
                  type="number"
                  name="latitude"
                  step="any"
                  min="-90"
                  max="90"
                  className="form-control"
                  placeholder={t("latitudeLabel")}
                  aria-label={t("latitudeLabel")}
                  value={latitude}
                  required={Boolean(longitude.trim())}
                  onChange={(e) => setLatitude(e.target.value)}
                />
              </div>
              <div className="col-6">
                <input
                  type="number"
                  name="longitude"
                  step="any"
                  min="-180"
                  max="180"
                  className="form-control"
                  placeholder={t("longitudeLabel")}
                  aria-label={t("longitudeLabel")}
                  value={longitude}
                  required={Boolean(latitude.trim())}
                  onChange={(e) => setLongitude(e.target.value)}
                />
              </div>
            </div>
            {locationFailed && (
              <div className="form-text text-danger">{t("locationError")}</div>
            )}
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

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex flex-wrap align-items-center gap-3">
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
            <div className="form-check form-switch mb-0">
              <input
                type="checkbox"
                name="missed"
                className="form-check-input"
                id="fuelMissed"
                defaultChecked={initialLog?.missed === 1}
              />
              <label className="form-check-label small" htmlFor="fuelMissed">
                {t("missedRefillLabel")}
              </label>
            </div>
          </div>
          <FormActions
            cancelHref={initialLog ? "#/fuel" : "#/"}
            submitLabel={t("saveAction")}
            submitting={submitting}
          />
        </div>
      </form>
    </section>
  );
}
