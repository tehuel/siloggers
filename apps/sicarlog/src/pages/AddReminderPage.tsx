import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { addMonths, format } from "date-fns";
import { FormActions, ResourceBreadcrumb } from "@siloggers/core/ui";
import {
  getVehicleCurrentOdometer,
  localDb,
  saveReminder,
  type ReminderRecord,
  type VehicleRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import { formatNumber, getVehicleUnits } from "../types.ts";

interface AddReminderPageProps {
  vehicle: VehicleRecord;
  editId?: string;
  onToast: (message: string) => void;
}

export function AddReminderPage({
  vehicle,
  editId,
  onToast,
}: AddReminderPageProps) {
  const initialReminder = useLiveQuery(
    async () => {
      if (!editId) return null;
      const found = await localDb.reminders.get(editId);
      return found && found.deleted === 0 && found.vehicle_id === vehicle.id
        ? found
        : null;
    },
    [editId, vehicle.id],
    undefined
  );
  const currentOdometer = useLiveQuery(
    () => getVehicleCurrentOdometer(vehicle.id),
    [vehicle.id],
    null as number | null
  );

  if (editId && initialReminder === undefined) return null;

  return (
    <AddReminderForm
      key={initialReminder?.id ?? "new-reminder"}
      vehicle={vehicle}
      currentOdometer={currentOdometer}
      initialReminder={initialReminder ?? undefined}
      onToast={onToast}
    />
  );
}

interface AddReminderFormProps {
  vehicle: VehicleRecord;
  currentOdometer: number | null;
  initialReminder?: ReminderRecord;
  onToast: (message: string) => void;
}

function AddReminderForm({
  vehicle,
  currentOdometer,
  initialReminder,
  onToast,
}: AddReminderFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const units = getVehicleUnits(vehicle.consumption_unit);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") || "").trim();
    if (!title) return;

    const dueDateRaw = String(fd.get("due_date") || "").trim();
    const dueOdometerRaw = String(fd.get("due_odometer") || "").trim();
    const intervalMonthsRaw = String(fd.get("interval_months") || "").trim();
    const intervalDistanceRaw = String(fd.get("interval_distance") || "").trim();
    const notesRaw = String(fd.get("notes") || "").trim();

    const intervalMonths = intervalMonthsRaw
      ? Math.round(Number(intervalMonthsRaw))
      : null;
    const intervalDistance = intervalDistanceRaw
      ? Number(intervalDistanceRaw)
      : null;

    if (
      (intervalMonths !== null &&
        (!Number.isFinite(intervalMonths) || intervalMonths <= 0)) ||
      (intervalDistance !== null &&
        (!Number.isFinite(intervalDistance) || intervalDistance <= 0))
    ) {
      setError(t("reminderTargetRequired"));
      return;
    }

    let dueDate: string | null = dueDateRaw || null;
    if (!dueDate && intervalMonths) {
      dueDate = format(addMonths(new Date(), intervalMonths), "yyyy-MM-dd");
    }

    let dueOdometer: number | null = dueOdometerRaw
      ? Number(dueOdometerRaw)
      : null;
    if (
      dueOdometer !== null &&
      (!Number.isFinite(dueOdometer) || dueOdometer < 0)
    ) {
      setError(t("reminderTargetRequired"));
      return;
    }
    if (dueOdometer === null && intervalDistance) {
      dueOdometer = Math.round((currentOdometer ?? 0) + intervalDistance);
    }

    if (!dueDate && dueOdometer === null) {
      setError(t("reminderTargetRequired"));
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await saveReminder(
        {
          vehicle_id: vehicle.id,
          title,
          due_date: dueDate,
          due_odometer: dueOdometer,
          interval_months: intervalMonths,
          interval_distance: intervalDistance,
          notes: notesRaw || null,
          completed: 0,
        },
        initialReminder?.id
      );
      onToast(t("reminderSavedToast"));
      window.location.hash = "#/reminders";
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <ResourceBreadcrumb
        name={t("remindersHeading")}
        href="#/reminders"
        section={
          initialReminder ? t("editReminderTitle") : t("newReminderTitle")
        }
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="row g-3 mb-3">
          <div className="col-12">
            <label className="form-label small fw-medium">
              {t("reminderTitleLabel")}
            </label>
            <input
              type="text"
              name="title"
              className="form-control"
              placeholder={t("reminderTitlePlaceholder")}
              defaultValue={initialReminder?.title ?? ""}
              autoFocus
              required
            />
          </div>

          <div className="col-12 col-sm-6">
            <label className="form-label small fw-medium">
              {t("dueOdometerLabel")}
            </label>
            <div className="input-group">
              <input
                type="number"
                name="due_odometer"
                step="1"
                min="0"
                className="form-control"
                placeholder={
                  currentOdometer !== null
                    ? String(Math.round(currentOdometer + 10000))
                    : "50000"
                }
                defaultValue={initialReminder?.due_odometer ?? ""}
              />
              <span className="input-group-text text-body-secondary">
                {units.distance}
              </span>
            </div>
            {currentOdometer !== null && (
              <div className="form-text">
                {t(
                  "currentOdometerHint",
                  formatNumber(currentOdometer),
                  units.distance
                )}
              </div>
            )}
          </div>

          <div className="col-12 col-sm-6">
            <label className="form-label small fw-medium">
              {t("dueDateLabel")}
            </label>
            <input
              type="date"
              name="due_date"
              className="form-control"
              defaultValue={initialReminder?.due_date ?? ""}
            />
          </div>

          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("repeatEveryDistanceLabel", units.distance)}
            </label>
            <div className="input-group">
              <input
                type="number"
                name="interval_distance"
                step="1"
                min="1"
                className="form-control"
                placeholder="10000"
                defaultValue={initialReminder?.interval_distance ?? ""}
              />
              <span className="input-group-text text-body-secondary">
                {units.distance}
              </span>
            </div>
          </div>

          <div className="col-12 col-sm-6">
            <label className="form-label small text-body-secondary">
              {t("repeatEveryMonthsLabel")}
            </label>
            <input
              type="number"
              name="interval_months"
              step="1"
              min="1"
              className="form-control"
              placeholder="12"
              defaultValue={initialReminder?.interval_months ?? ""}
            />
          </div>

          <div className="col-12">
            <label className="form-label small text-body-secondary">
              {t("notesLabel")}
            </label>
            <input
              type="text"
              name="notes"
              className="form-control"
              placeholder={t("notesOptionalPlaceholder")}
              defaultValue={initialReminder?.notes ?? ""}
            />
          </div>
        </div>

        {error && <div className="small text-danger mb-3">{error}</div>}

        <FormActions
          cancelHref={initialReminder ? "#/reminders" : "#/"}
          submitLabel={t("saveAction")}
          submitting={submitting}
        />
      </form>
    </section>
  );
}
