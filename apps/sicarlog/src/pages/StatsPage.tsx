import React, { useMemo } from "react";
import type { ExpenseRecord, RefillRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { StatCard } from "../components/StatCard.tsx";

interface StatsPageProps {
  vehicle: VehicleRecord;
  fuelLogs: readonly RefillRecord[];
  expenses: readonly ExpenseRecord[];
}

export function StatsPage({ vehicle, fuelLogs, expenses }: StatsPageProps) {
  const stats = useMemo(() => {
    const fuelCost = fuelLogs.reduce((sum, l) => sum + l.total_cost, 0);
    const totalVolume = fuelLogs.reduce((sum, l) => sum + l.volume, 0);
    const expenseCost = expenses.reduce((sum, e) => sum + e.amount, 0);

    const sorted = [...fuelLogs].sort((a, b) => a.odometer - b.odometer);
    const totalDistance =
      sorted.length >= 2
        ? sorted[sorted.length - 1]!.odometer - sorted[0]!.odometer
        : 0;

    let avgConsumption: string | null = null;
    const isMpg =
      vehicle.distance_unit === "mi" && vehicle.volume_unit === "gal";
    const consumptionLabel = isMpg
      ? "MPG"
      : `${vehicle.volume_unit || "L"}/100${vehicle.distance_unit || "km"}`;

    if (sorted.length >= 2 && totalDistance > 0) {
      const volumeUsed = sorted
        .slice(1)
        .reduce((sum, log) => sum + log.volume, 0);

      if (volumeUsed > 0) {
        avgConsumption = isMpg
          ? (totalDistance / volumeUsed).toFixed(1)
          : ((volumeUsed / totalDistance) * 100).toFixed(2);
      }
    }

    return {
      fuelCost: fuelCost.toFixed(2),
      totalVolume: totalVolume.toFixed(2),
      expenseCost: expenseCost.toFixed(2),
      totalDistance,
      avgConsumption,
      consumptionLabel,
    };
  }, [vehicle, fuelLogs, expenses]);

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
            label={t("avgConsumptionLabel", stats.consumptionLabel)}
            value={stats.avgConsumption ?? "—"}
          />
          <StatCard
            label={t("distanceTrackedLabel")}
            value={`${stats.totalDistance.toLocaleString()} ${vehicle.distance_unit}`}
          />
          <StatCard
            label={t("totalFuelCostLabel")}
            value={`${vehicle.currency}${stats.fuelCost}`}
          />
          <StatCard
            label={t("totalVolumeLabel")}
            value={`${stats.totalVolume} ${vehicle.volume_unit}`}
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
            value={`${vehicle.currency}${stats.expenseCost}`}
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
