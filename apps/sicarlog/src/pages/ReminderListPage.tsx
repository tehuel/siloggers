import { useMemo } from "react";
import { EmptyState, PageHeader } from "@siloggers/core/ui";
import type { ReminderRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { evaluateReminder, sortEvaluatedReminders } from "../reminders.ts";
import { getVehicleUnits } from "../types.ts";
import { ReminderRow } from "../components/ReminderRow.tsx";

interface ReminderListPageProps {
  vehicle: VehicleRecord;
  reminders: readonly ReminderRecord[];
  currentOdometer: number | null;
  isShared?: boolean;
  onCompleteReminder: (reminder: ReminderRecord) => void;
  onRemoveReminder: (reminder: ReminderRecord) => void;
}

export function ReminderListPage({
  vehicle,
  reminders,
  currentOdometer,
  isShared = false,
  onCompleteReminder,
  onRemoveReminder,
}: ReminderListPageProps) {
  const units = getVehicleUnits(vehicle.consumption_unit);

  const { active, completed } = useMemo(() => {
    const evaluated = sortEvaluatedReminders(
      reminders.map((r) =>
        evaluateReminder(r, currentOdometer, undefined, units.distance)
      )
    );
    return {
      active: evaluated.filter((item) => item.status !== "completed"),
      completed: evaluated.filter((item) => item.status === "completed"),
    };
  }, [reminders, currentOdometer, units.distance]);

  return (
    <section>
      <PageHeader
        title={t("remindersHeading")}
        actionHref="#/reminders/new"
        actionLabel={t("addReminderAction")}
        actionIcon="plus-lg"
      />

      {reminders.length === 0 ? (
        <EmptyState description={t("noReminders")} />
      ) : (
        <div className="d-flex flex-column gap-4">
          {active.length > 0 && (
            <div className="card border-0 bg-body rounded-3 overflow-hidden">
              <div className="list-group list-group-flush">
                {active.map((item) => (
                  <ReminderRow
                    key={item.reminder.id}
                    evaluated={item}
                    distanceUnit={units.distance}
                    isShared={isShared}
                    onComplete={onCompleteReminder}
                    onRemove={onRemoveReminder}
                  />
                ))}
              </div>
            </div>
          )}

          {completed.length > 0 && (
            <div>
              <h6 className="small text-body-secondary fw-medium mb-2">
                {t("reminderCompletedHeading")}
              </h6>
              <div className="card border-0 bg-body rounded-3 overflow-hidden">
                <div className="list-group list-group-flush">
                  {completed.map((item) => (
                    <ReminderRow
                      key={item.reminder.id}
                      evaluated={item}
                      distanceUnit={units.distance}
                      isShared={isShared}
                      onRemove={onRemoveReminder}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="small text-body-secondary text-end">
            {t("remindersCount", reminders.length)}
          </div>
        </div>
      )}
    </section>
  );
}
