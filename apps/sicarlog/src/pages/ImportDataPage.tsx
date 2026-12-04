import React, { useMemo, useState } from "react";
import { downloadCsvFile } from "@siloggers/core/csv";
import { Icon, InlineCodeText, PageHeader } from "@siloggers/core/ui";
import {
  parseExpensesCsv,
  parseRefillsCsv,
  sampleCsvForTarget,
  type ImportTarget,
} from "../csv.ts";
import {
  importExpenses,
  importRefills,
  type VehicleRecord,
} from "../db.ts";
import { t } from "../i18n/es.ts";

interface ImportDataPageProps {
  vehicles: VehicleRecord[];
  activeVehicleId: string | null;
  onSelectVehicle: (id: string) => void;
  onToast: (message: string) => void;
}

export function ImportDataPage({
  vehicles,
  activeVehicleId,
  onSelectVehicle,
  onToast,
}: ImportDataPageProps) {
  const [selectedVehicleId, setSelectedVehicleId] = useState(
    () => activeVehicleId ?? vehicles[0]?.id ?? ""
  );
  const [target, setTarget] = useState<ImportTarget>("refills");
  const [csvText, setCsvText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedVehicle = useMemo(() => {
    if (vehicles.length === 0) return null;
    return (
      vehicles.find((v) => v.id === selectedVehicleId) ??
      vehicles.find((v) => v.id === activeVehicleId) ??
      vehicles[0]!
    );
  }, [vehicles, selectedVehicleId, activeVehicleId]);

  const parsedRefills = useMemo(() => {
    if (csvText === null || target !== "refills") return null;
    return parseRefillsCsv(csvText);
  }, [csvText, target]);

  const parsedExpenses = useMemo(() => {
    if (csvText === null || target !== "expenses") return null;
    return parseExpensesCsv(csvText);
  }, [csvText, target]);

  if (!selectedVehicle) {
    return (
      <section>
        <PageHeader title={t("importDataTitle")} />
        <div className="card border-0 bg-body rounded-3 p-4 text-center">
          <h2 className="h6 mb-1">{t("importNoVehiclesTitle")}</h2>
          <p className="small text-body-secondary mb-3">
            {t("importNoVehiclesBody")}
          </p>
          <div>
            <a
              href="#/vehicles/new"
              className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
            >
              <Icon name="plus-lg" />
              <span>{t("addVehicleAction")}</span>
            </a>
          </div>
        </div>
      </section>
    );
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setCsvText(null);
      return;
    }
    setCsvText(await file.text());
  };

  const hasHeaderError =
    target === "refills"
      ? Boolean(
          parsedRefills &&
            (parsedRefills.missingColumns.length > 0 ||
              parsedRefills.missingPricingColumns)
        )
      : Boolean(parsedExpenses && parsedExpenses.missingColumns.length > 0);

  const validCount =
    target === "refills"
      ? (parsedRefills?.entries.length ?? 0)
      : (parsedExpenses?.entries.length ?? 0);

  const skippedCount =
    target === "refills"
      ? (parsedRefills?.skipped ?? 0)
      : (parsedExpenses?.skipped ?? 0);

  const canSubmit = !submitting && csvText !== null && !hasHeaderError && validCount > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    try {
      if (target === "refills" && parsedRefills) {
        const { imported, duplicates } = await importRefills(
          selectedVehicle.id,
          parsedRefills.entries
        );
        onSelectVehicle(selectedVehicle.id);
        onToast(t("importRefillsResultToast", imported, duplicates));
        window.location.hash = "#/fuel";
      } else if (target === "expenses" && parsedExpenses) {
        const { imported, duplicates } = await importExpenses(
          selectedVehicle.id,
          parsedExpenses.entries
        );
        onSelectVehicle(selectedVehicle.id);
        onToast(t("importExpensesResultToast", imported, duplicates));
        window.location.hash = "#/expenses";
      }
    } finally {
      setSubmitting(false);
    }
  };

  const headerErrors: string[] = [];
  if (target === "refills" && parsedRefills) {
    if (parsedRefills.missingColumns.length > 0) {
      headerErrors.push(t("importMissingColumns", parsedRefills.missingColumns));
    }
    if (parsedRefills.missingPricingColumns) {
      headerErrors.push(t("importMissingPricingColumns"));
    }
  } else if (target === "expenses" && parsedExpenses) {
    if (parsedExpenses.missingColumns.length > 0) {
      headerErrors.push(t("importMissingColumns", parsedExpenses.missingColumns));
    }
  }

  return (
    <section>
      <PageHeader title={t("importDataTitle")} />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="row g-3 mb-3">
          <div className="col-12 col-sm-6">
            <label htmlFor="import-vehicle" className="form-label small fw-medium">
              {t("importVehicleLabel")}
            </label>
            <select
              id="import-vehicle"
              className="form-select"
              value={selectedVehicle.id}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-sm-6">
            <label htmlFor="import-type" className="form-label small fw-medium">
              {t("importTypeLabel")}
            </label>
            <select
              id="import-type"
              className="form-select"
              value={target}
              onChange={(e) => setTarget(e.target.value as ImportTarget)}
            >
              <option value="refills">{t("importTypeRefills")}</option>
              <option value="expenses">{t("importTypeExpenses")}</option>
            </select>
          </div>
        </div>

        <div className="mb-3">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <label htmlFor="import-file" className="form-label small fw-medium mb-0">
              {t("importFileLabel")}
            </label>
            <button
              type="button"
              className="btn btn-link btn-sm text-decoration-none p-0 d-inline-flex align-items-center gap-1"
              onClick={() => {
                const sample = sampleCsvForTarget(target);
                downloadCsvFile(sample.filename, sample.content);
              }}
            >
              <Icon name="download" />
              <span>{t("importDownloadSample")}</span>
            </button>
          </div>
          <input
            id="import-file"
            type="file"
            accept=".csv,text/csv"
            className="form-control"
            onChange={(e) => void handleFileChange(e)}
            required
          />
          <div className="form-text">
            <InlineCodeText
              text={
                target === "refills"
                  ? t("importCsvHintRefills")
                  : t("importCsvHintExpenses")
              }
            />
          </div>

          {csvText !== null && (
            <div className="mt-2 small">
              {headerErrors.length > 0 ? (
                <span className="text-danger">
                  <InlineCodeText text={headerErrors.join(" ")} />
                </span>
              ) : validCount === 0 ? (
                <span className="text-danger">{t("importNoValidRows")}</span>
              ) : (
                <span className="text-body-secondary">
                  {target === "refills"
                    ? t("importSummaryRefillsReady", validCount)
                    : t("importSummaryExpensesReady", validCount)}
                  {skippedCount > 0
                    ? ` · ${t("importSummarySkipped", skippedCount)}`
                    : ""}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="d-flex justify-content-end align-items-center gap-2">
          <a
            href="#/settings"
            className="btn btn-link text-secondary text-decoration-none"
          >
            {t("cancel")}
          </a>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!canSubmit}
          >
            {t("importSubmit")}
          </button>
        </div>
      </form>
    </section>
  );
}
