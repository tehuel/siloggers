import React, { useMemo } from "react";
import type { ExpenseRecord, RefillRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { calcVehicleStats } from "../stats.ts";
import { getVehicleUnits } from "../types.ts";
import { StatCard } from "../components/StatCard.tsx";

interface StatsPageProps {
  vehicle: VehicleRecord;
  fuelLogs: readonly RefillRecord[];
  expenses: readonly ExpenseRecord[];
}

export function StatsPage({ vehicle, fuelLogs, expenses }: StatsPageProps) {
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
            label={t("avgConsumptionLabel", units.consumption)}
            value={
              stats.avgConsumption !== null
                ? stats.avgConsumption.toFixed(1)
                : "—"
            }
          />
          <StatCard
            label={t("distanceTrackedLabel")}
            value={`${stats.totalDistance.toLocaleString()} ${units.distance}`}
          />
          <StatCard
            label={t("totalFuelCostLabel")}
            value={`$${Math.round(stats.fuelCost).toLocaleString()}`}
          />
          <StatCard
            label={t("totalVolumeLabel")}
            value={`${Math.round(stats.totalVolume).toLocaleString()} ${units.volume}`}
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
            value={`$${Math.round(stats.expenseCost).toLocaleString()}`}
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
