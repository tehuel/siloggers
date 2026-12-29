import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Icon } from "@siloggers/core/ui";
import {
  getVehicleExpenses,
  getVehicleRefills,
  type ExpenseRecord,
  type RefillRecord,
  type VehicleRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import { calcVehicleStats } from "../stats.ts";
import {
  formatCurrency,
  formatNumber,
  getVehicleUnits,
} from "../types.ts";
import { StatCard } from "../components/StatCard.tsx";

interface StatsPageProps {
  vehicle: VehicleRecord;
}

export function StatsPage({ vehicle }: StatsPageProps) {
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

  const units = getVehicleUnits(vehicle.consumption_unit);
  const stats = useMemo(
    () => calcVehicleStats(fuelLogs, expenses, units.consumption),
    [fuelLogs, expenses, units.consumption]
  );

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
    </div>
  );
}
