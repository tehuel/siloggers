import React, { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ColorPicker, Icon, PageHeader, type IconName } from "@siloggers/core/ui";
import { createTrack, localDb, updateTrack } from "../db.ts";
import { t } from "../i18n/es.ts";
import {
  CHART_MODES,
  defaultChartMode,
  getTrackTypeLabel,
  parseChartMode,
  TRACK_TYPES,
  type ChartMode,
  type TrackType,
} from "../types.ts";

const CHART_MODE_OPTIONS: Record<ChartMode, { icon: IconName; label: () => string }> = {
  grid: { icon: "grid-3x3-gap", label: () => t("chartModeGrid") },
  bars: { icon: "bar-chart", label: () => t("chartModeBars") },
  line: { icon: "graph-up", label: () => t("chartModeLine") },
};

interface TrackFormPageProps {
  trackId?: string;
  onToast: (message: string) => void;
}

export function TrackFormPage({ trackId, onToast }: TrackFormPageProps) {
  const isEdit = Boolean(trackId);
  const track = useLiveQuery(
    async () => {
      if (!trackId) return null;
      const found = await localDb.tracks.get(trackId);
      return found && found.deleted === 0 ? found : null;
    },
    [trackId],
    undefined
  );

  const [name, setName] = useState("");
  const [type, setType] = useState<TrackType>("habit");
  const [color, setColor] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [chartDashboard, setChartDashboard] = useState<ChartMode>(() =>
    defaultChartMode("habit")
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!track) return;
    setName(track.name);
    setType(track.type);
    setColor(track.color ?? null);
    setDescription(track.description ?? "");
    setChartDashboard(
      parseChartMode(track.chart_dashboard, defaultChartMode(track.type))
    );
  }, [track]);

  if (isEdit && track === undefined) return null;

  if (isEdit && track === null) {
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

  const cancelHref = track
    ? `#/tracks/${encodeURIComponent(track.id)}`
    : "#/";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      if (track) {
        await updateTrack(track.id, {
          name: trimmed,
          color,
          description,
          chart_dashboard: chartDashboard,
        });
        onToast(t("trackUpdatedToast"));
        window.location.hash = `#/tracks/${encodeURIComponent(track.id)}`;
      } else {
        await createTrack({
          name: trimmed,
          type,
          color,
          description,
          chart_dashboard: chartDashboard,
        });
        window.location.hash = "#/";
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <PageHeader
        title={isEdit ? t("editTrackTitle") : t("createTrackTitle")}
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="mb-3">
          <label htmlFor="track-name" className="form-label small fw-medium">
            <span>{t("trackNameLabel")}</span>
            <span className="text-danger ms-1">*</span>
          </label>
          <input
            id="track-name"
            type="text"
            className="form-control"
            placeholder={t("trackNamePlaceholder")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            required
          />
        </div>

        {!isEdit && (
          <div className="mb-3">
            <label className="form-label small fw-medium d-block">
              {t("trackTypeLabel")}
            </label>
            <div
              className="btn-group w-100"
              role="group"
              aria-label={t("trackTypeLabel")}
            >
              {TRACK_TYPES.map((item) => (
                <React.Fragment key={item.value}>
                  <input
                    type="radio"
                    className="btn-check"
                    name="trackType"
                    id={`track-type-${item.value}`}
                    value={item.value}
                    checked={type === item.value}
                    onChange={() => setType(item.value)}
                  />
                  <label
                    className="btn btn-outline-secondary d-flex align-items-center justify-content-center gap-2 py-2"
                    htmlFor={`track-type-${item.value}`}
                  >
                    <Icon name={item.icon} />
                    <span>{getTrackTypeLabel(item.value)}</span>
                  </label>
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        <ColorPicker value={color} onChange={setColor} name="trackColor" />

        <div className="mb-3">
          <label className="form-label small fw-medium d-block">
            {t("chartDashboardLabel")}
          </label>
          <div
            className="btn-group w-100"
            role="group"
            aria-label={t("chartDashboardLabel")}
          >
            {CHART_MODES.map((mode) => {
              const option = CHART_MODE_OPTIONS[mode];
              return (
                <React.Fragment key={mode}>
                  <input
                    type="radio"
                    className="btn-check"
                    name="chartDashboard"
                    id={`chart-dashboard-${mode}`}
                    value={mode}
                    checked={chartDashboard === mode}
                    onChange={() => setChartDashboard(mode)}
                  />
                  <label
                    className="btn btn-outline-secondary d-flex align-items-center justify-content-center gap-2 py-2"
                    htmlFor={`chart-dashboard-${mode}`}
                  >
                    <Icon name={option.icon} />
                    <span>{option.label()}</span>
                  </label>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <div className="mb-3">
          <label
            htmlFor="track-description"
            className="form-label small fw-medium"
          >
            {t("trackDescriptionLabel")}
          </label>
          <input
            id="track-description"
            type="text"
            className="form-control"
            placeholder={t("trackDescriptionPlaceholder")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="d-flex justify-content-end align-items-center gap-2">
          <a
            href={cancelHref}
            className="btn btn-link text-secondary text-decoration-none"
          >
            {t("cancel")}
          </a>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || !name.trim()}
          >
            {isEdit ? t("saveChanges") : t("createTrackSubmit")}
          </button>
        </div>
      </form>
    </section>
  );
}
