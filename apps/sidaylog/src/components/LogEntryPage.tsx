import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { PageHeader } from "@siloggers/core/ui";
import { createEntry, localDb } from "../db.ts";
import { t } from "../i18n/es.ts";

function toLocalDatetimeInputValue(date: Date = new Date()): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

interface LogEntryPageProps {
  trackId: string;
  onToast: (message: string) => void;
}

export function LogEntryPage({ trackId, onToast }: LogEntryPageProps) {
  const track = useLiveQuery(
    async () => {
      const found = await localDb.tracks.get(trackId);
      return found && found.deleted === 0 ? found : null;
    },
    [trackId],
    undefined
  );

  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [timestamp, setTimestamp] = useState(() => toLocalDatetimeInputValue());
  const [submitting, setSubmitting] = useState(false);

  if (track === undefined) return null;

  if (track === null) {
    return (
      <div className="card border-0 bg-body rounded-3 p-4 text-center">
        <p className="text-body-secondary mb-3">{t("trackNotFound")}</p>
        <div>
          <a href="#/" className="btn btn-outline-secondary btn-sm">
            {t("backToDashboard")}
          </a>
        </div>
      </div>
    );
  }

  const isNumeric = track.type === "numeric";
  const isText = track.type === "text";
  const parsedValue = value.trim() === "" ? null : Number(value);
  const isValid =
    (!isNumeric || (parsedValue !== null && Number.isFinite(parsedValue))) &&
    (!isText || note.trim().length > 0) &&
    timestamp.trim().length > 0;

  const backHref = `#/tracks/${encodeURIComponent(track.id)}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || submitting) return;

    const date = new Date(timestamp);
    const isoTimestamp = Number.isNaN(date.getTime())
      ? new Date().toISOString()
      : date.toISOString();

    setSubmitting(true);
    try {
      await createEntry({
        track_id: track.id,
        value: isNumeric ? parsedValue : null,
        note: note.trim() || null,
        timestamp: isoTimestamp,
      });
      onToast(t("entryLoggedToast", track.name));
      window.location.hash = backHref;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <PageHeader title={t("logEntryTitle")} />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        {isNumeric && (
          <div className="mb-3">
            <label htmlFor="entry-value" className="form-label small fw-medium">
              <span>{t("valueLabel")}</span>
              <span className="text-danger ms-1">*</span>
            </label>
            <input
              type="number"
              step="any"
              className="form-control"
              id="entry-value"
              placeholder={t("valuePlaceholder")}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoFocus
              required
            />
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="entry-note" className="form-label small fw-medium">
            <span>{t("noteLabel")}</span>
            {isText && <span className="text-danger ms-1">*</span>}
          </label>
          <input
            type="text"
            className="form-control"
            id="entry-note"
            placeholder={t("noteOptionalPlaceholder")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            autoFocus={!isNumeric}
            required={isText}
          />
        </div>

        <div className="mb-3">
          <label
            htmlFor="entry-timestamp"
            className="form-label small fw-medium"
          >
            {t("timestampLabel")}
          </label>
          <input
            type="datetime-local"
            className="form-control"
            id="entry-timestamp"
            value={timestamp}
            onChange={(e) => setTimestamp(e.target.value)}
            required
          />
        </div>

        <div className="d-flex justify-content-end align-items-center gap-2">
          <a
            href={backHref}
            className="btn btn-link text-secondary text-decoration-none"
          >
            {t("cancel")}
          </a>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || !isValid}
          >
            {t("logEntrySubmit")}
          </button>
        </div>
      </form>
    </section>
  );
}
