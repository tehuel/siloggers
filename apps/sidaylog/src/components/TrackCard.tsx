import React, { useState } from "react";
import { createEntry, type TrackRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { getTrackIcon, getTrackTypeLabel } from "../types.ts";
import { Icon } from "./Icon.tsx";

interface TrackCardProps {
  track: TrackRecord;
  onToast: (message: string) => void;
  canReorder?: boolean;
  isDragging?: boolean;
  isDragOver?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onDragStart?: () => void;
  onDragOver?: () => void;
  onDrop?: () => void;
  onDragEnd?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

export function TrackCard({
  track,
  onToast,
  canReorder = false,
  isDragging = false,
  isDragOver = false,
  canMoveUp = false,
  canMoveDown = false,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMoveUp,
  onMoveDown,
}: TrackCardProps) {
  const [inputValue, setInputValue] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const icon = getTrackIcon(track.type);
  const typeLabel = getTrackTypeLabel(track.type);

  const handleHabitLog = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await createEntry({ track_id: track.id });
      onToast(t("entryLoggedToast", track.name));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (track.type === "numeric") {
      const parsed = Number(inputValue.trim());
      if (!inputValue.trim() || !Number.isFinite(parsed)) return;
      setSubmitting(true);
      try {
        await createEntry({ track_id: track.id, value: parsed });
        setInputValue("");
        onToast(t("entryLoggedToast", track.name));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const trimmed = inputValue.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await createEntry({ track_id: track.id, note: trimmed });
      setInputValue("");
      onToast(t("entryLoggedToast", track.name));
    } finally {
      setSubmitting(false);
    }
  };

  const cardClassName = [
    "card h-100 bg-body rounded-3",
    isDragOver ? "border border-primary" : "border-0",
    isDragging ? "opacity-50" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className="col"
      draggable={canReorder}
      onDragStart={onDragStart}
      onDragOver={(e) => {
        if (!canReorder) return;
        e.preventDefault();
        onDragOver?.();
      }}
      onDrop={(e) => {
        if (!canReorder) return;
        e.preventDefault();
        onDrop?.();
      }}
      onDragEnd={onDragEnd}
    >
      <div className={cardClassName} style={canReorder ? { cursor: "grab" } : undefined}>
        <div className="card-body p-3 d-flex flex-column justify-content-between">
          <div>
            <div className="d-flex align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2 text-truncate flex-grow-1">
                {track.color && (
                  <span
                    className="rounded-circle flex-shrink-0 d-inline-block"
                    style={{
                      width: "0.625rem",
                      height: "0.625rem",
                      backgroundColor: track.color,
                    }}
                  />
                )}
                <h2 className="h6 card-title mb-0 fw-semibold text-truncate" title={track.name}>
                  <a
                    href={`#/track/${encodeURIComponent(track.id)}`}
                    className="text-reset text-decoration-none"
                  >
                    {track.name}
                  </a>
                </h2>
              </div>
              <div className="d-flex align-items-center gap-2 flex-shrink-0">
                {canReorder && (
                  <div className="d-flex d-md-none align-items-center gap-1">
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-body-secondary lh-1"
                      aria-label={t("moveTrackUp")}
                      disabled={!canMoveUp}
                      onClick={onMoveUp}
                    >
                      <Icon name="arrow-up" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-body-secondary lh-1"
                      aria-label={t("moveTrackDown")}
                      disabled={!canMoveDown}
                      onClick={onMoveDown}
                    >
                      <Icon name="arrow-down" />
                    </button>
                  </div>
                )}
                <span className="text-body-secondary lh-1" title={typeLabel}>
                  <Icon name={icon} className="fs-5" />
                </span>
              </div>
            </div>

            {track.description && (
              <p className="card-text text-body-secondary small mb-0 mt-1 text-truncate">
                {track.description}
              </p>
            )}
          </div>

          <div className="pt-3">
            {track.type === "habit" ? (
              <button
                type="button"
                className="btn btn-sm btn-primary w-100 d-flex align-items-center justify-content-center gap-1"
                disabled={submitting}
                onClick={() => void handleHabitLog()}
              >
                {submitting && (
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                )}
                <span>{t("completeAction")}</span>
              </button>
            ) : (
              <form className="m-0 p-0 d-flex" onSubmit={(e) => void handleFormLog(e)}>
                <div className="input-group input-group-sm">
                  {track.type === "numeric" ? (
                    <input
                      type="number"
                      step="any"
                      className="form-control border-0 bg-body-secondary shadow-none"
                      placeholder={t("valuePlaceholder")}
                      aria-label={t("valueLabel")}
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      required
                    />
                  ) : (
                    <input
                      type="text"
                      className="form-control border-0 bg-body-secondary shadow-none"
                      placeholder={t("notePlaceholder")}
                      aria-label={t("noteLabel")}
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      required
                    />
                  )}
                  <button
                    type="submit"
                    className="btn btn-primary d-flex align-items-center gap-1"
                    disabled={submitting || !inputValue.trim()}
                  >
                    {submitting && (
                      <span
                        className="spinner-border spinner-border-sm"
                        role="status"
                        aria-hidden="true"
                      />
                    )}
                    <span>{t("logAction")}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
