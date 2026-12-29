import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ConfirmModal, EmptyState, PageHeader } from "@siloggers/core/ui";
import {
  completeReminder,
  deleteReminder,
  getVehicleCurrentOdometer,
  getVehicleReminders,
  isVehicleShared,
  type ReminderRecord,
  type VehicleRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import {
  evaluateReminder,
  isRecurringReminder,
  sortEvaluatedReminders,
} from "../reminders.ts";
import { getVehicleUnits } from "../types.ts";
import { ReminderRow } from "../components/ReminderRow.tsx";

interface ReminderListPageProps {
  vehicle: VehicleRecord;
  onToast: (message: string) => void;
}

export function ReminderListPage({ vehicle, onToast }: ReminderListPageProps) {
  const [confirmTarget, setConfirmTarget] = useState<ReminderRecord | null>(
    null
  );
  const reminders = useLiveQuery(
    () => getVehicleReminders(vehicle.id),
    [vehicle.id],
    [] as ReminderRecord[]
  );
  const currentOdometer = useLiveQuery(
    () => getVehicleCurrentOdometer(vehicle.id),
    [vehicle.id],
    null as number | null
  );
  const isShared = useLiveQuery(
    () => isVehicleShared(vehicle.id),
    [vehicle.id],
    false
  );
  const units = getVehicleUnits(vehicle.consumption_unit);

  const handleCompleteReminder = async (reminder: ReminderRecord) => {
    const recurring = isRecurringReminder(reminder);
    await completeReminder(reminder, currentOdometer);
    onToast(
      recurring ? t("reminderRescheduledToast") : t("reminderCompletedToast")
    );
  };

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
                    onComplete={(r) => void handleCompleteReminder(r)}
                    onRemove={setConfirmTarget}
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
                      onRemove={setConfirmTarget}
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

      <ConfirmModal
        open={confirmTarget !== null}
        question={t("confirmDeleteReminder")}
        onClose={() => setConfirmTarget(null)}
        onConfirm={async () => {
          if (!confirmTarget) return;
          await deleteReminder(confirmTarget.id);
          onToast(t("reminderDeletedToast"));
        }}
      />
    </section>
  );
}
