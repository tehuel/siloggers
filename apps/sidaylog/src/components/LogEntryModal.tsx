import React, { useEffect, useRef, useState } from "react";
import { createEntry, type TrackRecord } from "../db.ts";
import { t } from "../i18n/es.ts";

function toLocalDatetimeInputValue(date: Date = new Date()): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

interface LogEntryModalProps {
  track: TrackRecord;
  open: boolean;
  onClose: () => void;
  onToast: (message: string) => void;
}

export function LogEntryModal({
  track,
  open,
  onClose,
  onToast,
}: LogEntryModalProps) {
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [timestamp, setTimestamp] = useState(() => toLocalDatetimeInputValue());
  const [submitting, setSubmitting] = useState(false);

  const valueRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);

  const isNumeric = track.type === "numeric";
  const isText = track.type === "text";

  useEffect(() => {
    if (!open) return;
    setValue("");
    setNote("");
    setTimestamp(toLocalDatetimeInputValue());

    const frame = requestAnimationFrame(() => {
      if (isNumeric) valueRef.current?.focus();
      else noteRef.current?.focus();
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, isNumeric, onClose]);

  if (!open) return null;

  const parsedValue = value.trim() === "" ? null : Number(value);
  const isValid =
    (!isNumeric || (parsedValue !== null && Number.isFinite(parsedValue))) &&
    (!isText || note.trim().length > 0) &&
    timestamp.trim().length > 0;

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
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="modal-backdrop fade show" onClick={onClose} />
      <div
        className="modal fade show d-block"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="logEntryModalLabel"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0">
            <div className="modal-header border-0 pb-0">
              <h5 className="modal-title" id="logEntryModalLabel">
                {t("logEntryTitle")}
              </h5>
              <button
                type="button"
                className="btn-close"
                aria-label={t("close")}
                onClick={onClose}
              />
            </div>

            <form onSubmit={(e) => void handleSubmit(e)}>
              <div className="modal-body p-4">
                {isNumeric && (
                  <div className="mb-3">
                    <label htmlFor="logModal-value" className="form-label fw-medium">
                      <span>{t("valueLabel")}</span>
                      <span className="text-danger ms-1">*</span>
                    </label>
                    <input
                      ref={valueRef}
                      type="number"
                      step="any"
                      className="form-control"
                      id="logModal-value"
                      placeholder={t("valuePlaceholder")}
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="mb-3">
                  <label htmlFor="logModal-note" className="form-label fw-medium">
                    <span>{t("noteLabel")}</span>
                    {isText && <span className="text-danger ms-1">*</span>}
                  </label>
                  <input
                    ref={noteRef}
                    type="text"
                    className="form-control"
                    id="logModal-note"
                    placeholder={t("noteOptionalPlaceholder")}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    required={isText}
                  />
                </div>

                <div className="mb-0">
                  <label htmlFor="logModal-timestamp" className="form-label fw-medium">
                    {t("timestampLabel")}
                  </label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    id="logModal-timestamp"
                    value={timestamp}
                    onChange={(e) => setTimestamp(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer border-0 pt-0">
                <button
                  type="button"
                  className="btn btn-link text-secondary text-decoration-none"
                  onClick={onClose}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary d-flex align-items-center gap-2"
                  disabled={submitting || !isValid}
                >
                  {submitting && (
                    <span
                      className="spinner-border spinner-border-sm"
                      role="status"
                      aria-hidden="true"
                    />
                  )}
                  <span>{t("logEntrySubmit")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
