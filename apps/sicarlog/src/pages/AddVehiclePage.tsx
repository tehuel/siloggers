import React, { useState } from "react";
import {
  ColorPicker,
  FormActions,
  PageHeader,
  ResourceBreadcrumb,
} from "@siloggers/core/ui";
import { saveVehicle, type VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import {
  CONSUMPTION_UNITS,
  getVehicleUnits,
  type ConsumptionUnit,
} from "../types.ts";

interface AddVehiclePageProps {
  initialVehicle?: VehicleRecord;
  onSelectVehicle: (id: string) => void;
  onToast: (message: string) => void;
}

export function AddVehiclePage({
  initialVehicle,
  onSelectVehicle,
  onToast,
}: AddVehiclePageProps) {
  const [submitting, setSubmitting] = useState(false);
  const [color, setColor] = useState<string | null>(
    initialVehicle?.color ?? null
  );
  const isEdit = Boolean(initialVehicle);
  const cancelHref = initialVehicle ? "#/vehicles" : "#/";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    if (!name) return;

    setSubmitting(true);
    try {
      const saved = await saveVehicle(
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
      onSelectVehicle(saved.id);
      onToast(t("vehicleSavedToast"));
      window.location.hash = initialVehicle ? "#/vehicles" : "#/";
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      {initialVehicle ? (
        <ResourceBreadcrumb
          name={initialVehicle.name}
          href="#/vehicles"
          color={initialVehicle.color}
          section={t("editVehicleTitle")}
        />
      ) : (
        <PageHeader title={t("newVehicleTitle")} />
      )}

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
        <FormActions
          cancelHref={cancelHref}
          submitLabel={t("saveAction")}
          submitting={submitting}
        />
      </form>
    </section>
  );
}
