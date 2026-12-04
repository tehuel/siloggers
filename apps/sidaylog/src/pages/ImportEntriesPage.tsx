import React, { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { downloadCsvFile } from "@siloggers/core/csv";
import { Icon, InlineCodeText, PageHeader } from "@siloggers/core/ui";
import { parseEntriesCsv, sampleCsvForTrackType } from "../csv.ts";
import { importTrackEntries, localDb } from "../db.ts";
import { t } from "../i18n/es.ts";
import { getTrackTypeLabel, type TrackType } from "../types.ts";

interface ImportEntriesPageProps {
  onToast: (message: string) => void;
}

function csvHintForType(type: TrackType): string {
  switch (type) {
    case "habit":
      return t("importCsvHintHabit");
    case "numeric":
      return t("importCsvHintNumeric");
    case "text":
      return t("importCsvHintText");
  }
}

export function ImportEntriesPage({ onToast }: ImportEntriesPageProps) {
  const tracks = useLiveQuery(
    async () => {
      const rows = await localDb.tracks.where("deleted").equals(0).toArray();
      rows.sort(
        (a, b) =>
          (b.sort_order ?? 0) - (a.sort_order ?? 0) ||
          b.created_at.localeCompare(a.created_at)
      );
      return rows;
    },
    []
  );

  const [selectedTrackId, setSelectedTrackId] = useState("");
  const [csvText, setCsvText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedTrack = useMemo(() => {
    if (!tracks || tracks.length === 0) return null;
    return tracks.find((tr) => tr.id === selectedTrackId) ?? tracks[0]!;
  }, [tracks, selectedTrackId]);

  const parsed = useMemo(() => {
    if (csvText === null || !selectedTrack) return null;
    return parseEntriesCsv(csvText, selectedTrack.type);
  }, [csvText, selectedTrack]);

  if (tracks === undefined) return null;

  if (tracks.length === 0 || !selectedTrack) {
    return (
      <section>
        <PageHeader title={t("importEntriesTitle")} />
        <div className="card border-0 bg-body rounded-3 p-4 text-center">
          <h2 className="h6 mb-1">{t("noTracksTitle")}</h2>
          <p className="small text-body-secondary mb-3">{t("noTracksBody")}</p>
          <div>
            <a
              href="#/tracks/new"
              className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
            >
              <Icon name="plus-lg" />
              <span>{t("newTrack")}</span>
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

  const canSubmit =
    !submitting &&
    parsed !== null &&
    !parsed.missingTimestampColumn &&
    parsed.entries.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !parsed) return;

    setSubmitting(true);
    try {
      const { imported, duplicates } = await importTrackEntries(
        selectedTrack.id,
        parsed.entries
      );
      onToast(t("importResultToast", imported, duplicates));
      window.location.hash = `#/tracks/${encodeURIComponent(selectedTrack.id)}`;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <PageHeader title={t("importEntriesTitle")} />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="mb-3">
          <label htmlFor="import-track" className="form-label small fw-medium">
            {t("importTrackLabel")}
          </label>
          <select
            id="import-track"
            className="form-select"
            value={selectedTrack.id}
            onChange={(e) => setSelectedTrackId(e.target.value)}
          >
            {tracks.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.name} ({getTrackTypeLabel(tr.type)})
              </option>
            ))}
          </select>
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
                const sample = sampleCsvForTrackType(selectedTrack.type);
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
            <InlineCodeText text={csvHintForType(selectedTrack.type)} />
          </div>

          {parsed && (
            <div className="mt-2 small">
              {parsed.missingTimestampColumn ? (
                <span className="text-danger">
                  <InlineCodeText text={t("importMissingTimestamp")} />
                </span>
              ) : parsed.entries.length === 0 ? (
                <span className="text-danger">{t("importNoValidRows")}</span>
              ) : (
                <span className="text-body-secondary">
                  {t("importSummaryReady", parsed.entries.length)}
                  {parsed.skipped > 0
                    ? ` · ${t("importSummarySkipped", parsed.skipped)}`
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
