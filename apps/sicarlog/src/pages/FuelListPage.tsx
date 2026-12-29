import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ConfirmModal,
  EmptyState,
  PageHeader,
  Pagination,
} from "@siloggers/core/ui";
import {
  deleteRefill,
  getVehicleRefills,
  isVehicleShared,
  type RefillRecord,
  type VehicleRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import { getVehicleUnits, PAGE_SIZE } from "../types.ts";
import { FuelLogItem } from "../components/FuelLogItem.tsx";

interface FuelListPageProps {
  vehicle: VehicleRecord;
  onToast: (message: string) => void;
}

export function FuelListPage({ vehicle, onToast }: FuelListPageProps) {
  const [page, setPage] = useState(1);
  const [confirmTarget, setConfirmTarget] = useState<RefillRecord | null>(null);
  const fuelLogs = useLiveQuery(
    () => getVehicleRefills(vehicle.id),
    [vehicle.id],
    [] as RefillRecord[]
  );
  const isShared = useLiveQuery(
    () => isVehicleShared(vehicle.id),
    [vehicle.id],
    false
  );
  const units = getVehicleUnits(vehicle.consumption_unit);

  const totalPages = Math.max(1, Math.ceil(fuelLogs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pagedLogs = fuelLogs.slice(start, start + PAGE_SIZE);

  return (
    <section>
      <PageHeader
        title={t("fuelHeading")}
        actionHref="#/fuel/new"
        actionLabel={t("addFuelAction")}
        actionIcon="plus-lg"
      />

      {fuelLogs.length === 0 ? (
        <EmptyState description={t("noFuelLogs")} />
      ) : (
        <div className="card border-0 bg-body rounded-3 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr className="small text-body-secondary">
                  <th scope="col" className="ps-3 py-2 fw-normal">
                    {t("dateLabel")}
                  </th>
                  <th scope="col" className="py-2 fw-normal">
                    {`${t("fuelCol")} (${units.volume})`}
                  </th>
                  <th scope="col" className="py-2 fw-normal">
                    {`${t("distanceCol")} (${units.distance})`}
                  </th>
                  <th scope="col" className="py-2 fw-normal">
                    {`${t("consumptionCol")} (${units.consumption})`}
                  </th>
                  <th scope="col" className="py-2 text-end fw-normal">
                    {`${t("totalCol")} ($)`}
                  </th>
                  <th
                    scope="col"
                    className="pe-2 py-2"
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
                    isShared={isShared}
                    onRemove={setConfirmTarget}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        ariaLabel={t("fuelHeading")}
        countLabel={
          fuelLogs.length > 0 ? t("fuelLogsCount", fuelLogs.length) : undefined
        }
        onPageChange={setPage}
      />

      <ConfirmModal
        open={confirmTarget !== null}
        question={t("confirmDeleteRefill")}
        onClose={() => setConfirmTarget(null)}
        onConfirm={async () => {
          if (!confirmTarget) return;
          await deleteRefill(confirmTarget.id);
          onToast(t("refillDeletedToast"));
        }}
      />
    </section>
  );
}
