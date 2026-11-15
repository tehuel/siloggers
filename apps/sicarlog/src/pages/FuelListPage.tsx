import React, { useEffect, useMemo, useState } from "react";
import type { RefillRecord, VehicleRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { PAGE_SIZE } from "../types.ts";
import { EmptyState } from "../components/EmptyState.tsx";
import { FuelLogItem } from "../components/FuelLogItem.tsx";
import { PageHeader } from "../components/PageHeader.tsx";
import { Pagination } from "../components/Pagination.tsx";

interface FuelListPageProps {
  vehicle: VehicleRecord;
  fuelLogs: readonly RefillRecord[];
  onRemoveRefill: (log: RefillRecord) => void;
}

export function FuelListPage({
  vehicle,
  fuelLogs,
  onRemoveRefill,
}: FuelListPageProps) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [vehicle.id]);

  const totalPages = Math.max(1, Math.ceil(fuelLogs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;

  const pagedLogs = useMemo(
    () => fuelLogs.slice(start, start + PAGE_SIZE),
    [fuelLogs, start]
  );

  return (
    <section>
      <PageHeader
        title={t("fuelHeading")}
        actionHref="#add-fuel"
        actionLabel={`+ ${t("addFuelAction")}`}
      />

      <div className="card border-0 bg-body rounded-3">
        <div className="card-body p-3">
          {fuelLogs.length === 0 ? (
            <EmptyState message={t("noFuelLogs")} />
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr className="small text-body-secondary">
                    <th scope="col" className="ps-0 fw-normal">
                      {t("dateLabel")}
                    </th>
                    <th scope="col" className="fw-normal">
                      {t("fuelCol")}
                    </th>
                    <th scope="col" className="fw-normal">
                      {t("distanceCol")}
                    </th>
                    <th scope="col" className="fw-normal">
                      {t("consumptionCol")}
                    </th>
                    <th scope="col" className="text-end fw-normal">
                      {t("totalCol")}
                    </th>
                    <th
                      scope="col"
                      className="pe-0"
                      aria-label={t("actionsLabel")}
                    />
                  </tr>
                </thead>
                <tbody>
                  {pagedLogs.map((log, index) => (
                    <FuelLogItem
                      key={log.id}
                      log={log}
                      previousLog={fuelLogs[start + index + 1]}
                      vehicle={vehicle}
                      onRemove={onRemoveRefill}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {fuelLogs.length > 0 && (
        <p className="text-body-secondary small mt-2 mb-0 text-end">
          {t("fuelLogsCount", fuelLogs.length)}
        </p>
      )}

      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        ariaLabel={t("fuelHeading")}
        onPageChange={setPage}
      />
    </section>
  );
}
