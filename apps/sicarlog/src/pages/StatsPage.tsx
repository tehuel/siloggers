import React, { useMemo } from "react";
import type { ExpenseRecord, RefillRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { calcVehicleStats } from "../stats.ts";
import { StatCard } from "../components/StatCard.tsx";

interface StatsPageProps {
  vehicle: VehicleRecord;
  fuelLogs: readonly RefillRecord[];
  expenses: readonly ExpenseRecord[];
}

export function StatsPage({ vehicle, fuelLogs, expenses }: StatsPageProps) {
  const consumptionUnit = vehicle.consumption_unit || "L/100km";
  const stats = useMemo(
    () => calcVehicleStats(fuelLogs, expenses, consumptionUnit),
    [fuelLogs, expenses, consumptionUnit]
  );

  return (
    <div className="d-flex flex-column gap-4">
      <section>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <a
            href="#fuel"
            className="h6 mb-0 fw-medium link-secondary link-offset-2 link-underline-opacity-25 link-underline-opacity-100-hover"
          >
            {t("fuelHeading")}
          </a>
          <a href="#add-fuel" className="btn btn-sm btn-primary">
            {`+ ${t("addFuelAction")}`}
          </a>
        </div>
        <div className="row g-3">
          <StatCard
            label={t("avgConsumptionLabel", consumptionUnit)}
            value={
              stats.avgConsumption !== null
                ? stats.avgConsumption.toFixed(2)
                : "—"
            }
          />
          <StatCard
            label={t("distanceTrackedLabel")}
            value={`${stats.totalDistance.toLocaleString()} ${vehicle.distance_unit}`}
          />
          <StatCard
            label={t("totalFuelCostLabel")}
            value={`${vehicle.currency}${stats.fuelCost.toFixed(2)}`}
          />
          <StatCard
            label={t("totalVolumeLabel")}
            value={`${stats.totalVolume.toFixed(2)} ${vehicle.volume_unit}`}
          />
        </div>
      </section>

      <section>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <a
            href="#expenses"
            className="h6 mb-0 fw-medium link-secondary link-offset-2 link-underline-opacity-25 link-underline-opacity-100-hover"
          >
            {t("expensesHeading")}
          </a>
          <a href="#add-expense" className="btn btn-sm btn-primary">
            {`+ ${t("addExpenseAction")}`}
          </a>
        </div>
        <div className="row g-3">
          <StatCard
            label={t("totalExpensesLabel")}
            value={`${vehicle.currency}${stats.expenseCost.toFixed(2)}`}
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
