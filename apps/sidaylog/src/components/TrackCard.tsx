import React, { useState } from "react";
import { ColorDot, Icon } from "@siloggers/core/ui";
import { createEntry, type EntryRecord, type TrackRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import {
  defaultChartMode,
  getTrackIcon,
  getTrackTypeLabel,
  parseChartMode,
} from "../types.ts";
import type { SortableHandleProps } from "./SortableGrid.tsx";
import { TrackChart } from "./TrackChart.tsx";

const DASHBOARD_CHART_HEIGHT = 24;

interface TrackCardProps {
  track: TrackRecord;
  entries?: readonly EntryRecord[];
  isShared?: boolean;
  onToast: (message: string) => void;
  handleProps?: SortableHandleProps;
  isDragging?: boolean;
  isOverlay?: boolean;
}

export function TrackCard({
  track,
  entries = [],
  isShared = false,
  onToast,
  handleProps,
  isDragging = false,
  isOverlay = false,
}: TrackCardProps) {
  const [inputValue, setInputValue] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const icon = getTrackIcon(track.type);
  const typeLabel = getTrackTypeLabel(track.type);
  const chartMode = parseChartMode(
    track.chart_dashboard,
    defaultChartMode(track.type)
  );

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
    "card h-100 border-0 bg-body rounded-3",
    isDragging && !isOverlay ? "opacity-25" : "",
    isOverlay ? "shadow" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cardClassName}>
      <div className="card-body p-3 d-flex flex-column justify-content-between">
        <div>
          <div className="d-flex align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-2 text-truncate flex-grow-1">
              {handleProps && (
                <button
                  ref={handleProps.ref}
                  type="button"
                  className="btn btn-link btn-sm p-0 text-body-secondary lh-1 flex-shrink-0 position-relative z-2"
                  aria-label={t("reorderTrack")}
                  title={t("reorderTrack")}
                  style={{
                    cursor: handleProps.isDragging ? "grabbing" : "grab",
                    touchAction: "none",
                  }}
                  {...handleProps.attributes}
                  {...handleProps.listeners}
                >
                  <Icon name="grip-vertical" />
                </button>
              )}
                <ColorDot color={track.color} />
                <h2 className="h6 card-title mb-0 fw-semibold text-truncate">
                  <a
                    href={`#/tracks/${encodeURIComponent(track.id)}`}
                    className="text-reset text-decoration-none stretched-link"
                  >
                    {track.name}
                  </a>
                </h2>
              </div>
              <span className="d-inline-flex align-items-center gap-2 text-body-secondary lh-1 flex-shrink-0">
                {isShared && (
                  <span title={t("sharedBadge")}>
                    <Icon name="people" />
                  </span>
                )}
                <span title={typeLabel}>
                  <Icon name={icon} className="fs-5" />
                </span>
              </span>
            </div>

            {track.description && (
              <p className="card-text text-body-secondary small mb-0 mt-1 text-truncate">
                {track.description}
              </p>
            )}
          </div>

          <div className="pt-3 d-flex flex-column gap-2">
            <TrackChart
              track={track}
              entries={entries}
              mode={chartMode}
              range="7d"
              height={DASHBOARD_CHART_HEIGHT}
              compact
            />

            <div className="position-relative z-2">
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
