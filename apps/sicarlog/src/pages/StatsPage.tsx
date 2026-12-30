import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Icon } from "@siloggers/core/ui";
import {
  completeReminder,
  getVehicleExpenses,
  getVehicleRefills,
  getVehicleReminders,
  type ExpenseRecord,
  type RefillRecord,
  type ReminderRecord,
  type VehicleRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import {
  evaluateReminder,
  getCurrentOdometer,
  isRecurringReminder,
  sortEvaluatedReminders,
} from "../reminders.ts";
import { calcVehicleStats } from "../stats.ts";
import {
  formatCurrency,
  formatNumber,
  getVehicleUnits,
} from "../types.ts";
import { ReminderRow } from "../components/ReminderRow.tsx";
import { StatCard } from "../components/StatCard.tsx";

interface StatsPageProps {
  vehicle: VehicleRecord;
  onToast: (message: string) => void;
}

export function StatsPage({ vehicle, onToast }: StatsPageProps) {
  const fuelLogs = useLiveQuery(
    () => getVehicleRefills(vehicle.id),
    [vehicle.id],
    [] as RefillRecord[]
  );
  const expenses = useLiveQuery(
    () => getVehicleExpenses(vehicle.id),
    [vehicle.id],
    [] as ExpenseRecord[]
  );
  const reminders = useLiveQuery(
    () => getVehicleReminders(vehicle.id),
    [vehicle.id],
    [] as ReminderRecord[]
  );
  const currentOdometer = useMemo(
    () => getCurrentOdometer(fuelLogs, expenses),
    [fuelLogs, expenses]
  );

  const handleCompleteReminder = async (reminder: ReminderRecord) => {
    const recurring = isRecurringReminder(reminder);
    await completeReminder(reminder, currentOdometer);
    onToast(
      recurring ? t("reminderRescheduledToast") : t("reminderCompletedToast")
    );
  };
  const units = getVehicleUnits(vehicle.consumption_unit);
  const stats = useMemo(
    () => calcVehicleStats(fuelLogs, expenses, units.consumption),
    [fuelLogs, expenses, units.consumption]
  );

  const visibleReminders = useMemo(() => {
    const active = sortEvaluatedReminders(
      reminders
        .filter((r) => r.completed === 0)
        .map((r) => evaluateReminder(r, currentOdometer, undefined, units.distance))
    );
    const urgent = active.filter(
      (item) => item.status === "overdue" || item.status === "soon"
    );
    return urgent.length > 0 ? urgent : active.slice(0, 3);
  }, [reminders, currentOdometer, units.distance]);

  return (
    <div className="d-flex flex-column gap-4">
      <section>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <a
            href="#/fuel"
            className="h6 mb-0 fw-medium link-secondary link-offset-2 link-underline-opacity-25 link-underline-opacity-100-hover"
          >
            {t("fuelHeading")}
          </a>
          <a
            href="#/fuel/new"
            className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
          >
            <Icon name="plus-lg" />
            <span>{t("addFuelAction")}</span>
          </a>
        </div>
        <div className="row g-3">
          <StatCard
            label={t("avgConsumptionLabel", units.consumption)}
            value={
              stats.avgConsumption !== null
                ? formatNumber(stats.avgConsumption, 1)
                : "—"
            }
          />
          <StatCard
            label={t("distanceTrackedLabel")}
            value={`${formatNumber(stats.totalDistance)} ${units.distance}`}
          />
          <StatCard
            label={t("totalFuelCostLabel")}
            value={formatCurrency(stats.fuelCost)}
          />
          <StatCard
            label={t("totalVolumeLabel")}
            value={`${formatNumber(stats.totalVolume)} ${units.volume}`}
          />
        </div>
      </section>

      <section>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <a
            href="#/expenses"
            className="h6 mb-0 fw-medium link-secondary link-offset-2 link-underline-opacity-25 link-underline-opacity-100-hover"
          >
            {t("expensesHeading")}
          </a>
          <a
            href="#/expenses/new"
            className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
          >
            <Icon name="plus-lg" />
            <span>{t("addExpenseAction")}</span>
          </a>
        </div>
        <div className="row g-3">
          <StatCard
            label={t("totalExpensesLabel")}
            value={formatCurrency(stats.expenseCost)}
          />
          <StatCard
            label={t("loggedExpensesLabel")}
            value={String(expenses.length)}
          />
        </div>
      </section>

      <section>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <a
            href="#/reminders"
            className="h6 mb-0 fw-medium link-secondary link-offset-2 link-underline-opacity-25 link-underline-opacity-100-hover"
          >
            {t("remindersHeading")}
          </a>
          <a
            href="#/reminders/new"
            className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
          >
            <Icon name="plus-lg" />
            <span>{t("addReminderAction")}</span>
          </a>
        </div>
        {visibleReminders.length === 0 ? (
          <p className="small text-body-secondary mb-0">{t("noReminders")}</p>
        ) : (
          <div className="card border-0 bg-body rounded-3 overflow-hidden">
            <div className="list-group list-group-flush">
              {visibleReminders.map((item) => (
                <ReminderRow
                  key={item.reminder.id}
                  evaluated={item}
                  distanceUnit={units.distance}
                  compact
                  onComplete={(r) => void handleCompleteReminder(r)}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
