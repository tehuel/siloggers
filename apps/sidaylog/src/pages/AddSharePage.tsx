import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { EmptyState, FormActions, ResourceBreadcrumb } from "@siloggers/core/ui";
import { createShare, localDb } from "../db.ts";
import { t } from "../i18n/index.ts";
import { CHART_RANGES, type ChartRange } from "../types.ts";

const MIN_UTC_OFFSET = -12;
const MAX_UTC_OFFSET = 12;

const RANGE_LABELS: Record<ChartRange, () => string> = {
  "7d": () => t("chartRange7d"),
  "30d": () => t("chartRange30d"),
  "12m": () => t("chartRange12m"),
};

function getDefaultUtcOffset(): number {
  const raw = Math.round(-new Date().getTimezoneOffset() / 60);
  return Math.max(MIN_UTC_OFFSET, Math.min(MAX_UTC_OFFSET, raw));
}

function formatUtcOffset(hours: number): string {
  if (hours === 0) return "UTC";
  const sign = hours > 0 ? "+" : "-";
  return `${sign}${String(Math.abs(hours)).padStart(2, "0")}:00`;
}

interface AddSharePageProps {
  trackId: string;
  onToast: (message: string) => void;
}

export function AddSharePage({ trackId, onToast }: AddSharePageProps) {
  const track = useLiveQuery(
    async () => {
      const found = await localDb.tracks.get(trackId);
      return found && found.deleted === 0 ? found : null;
    },
    [trackId],
    undefined
  );

  const [label, setLabel] = useState("");
  const [range, setRange] = useState<ChartRange>("30d");
  const [utcOffset, setUtcOffset] = useState(getDefaultUtcOffset);
  const [submitting, setSubmitting] = useState(false);

  if (track === undefined) return null;

  if (track === null) {
    return (
      <EmptyState
        description={t("trackNotFound")}
        action={
          <a href="#/" className="btn btn-outline-secondary btn-sm">
            {t("backToDashboard")}
          </a>
        }
      />
    );
  }

  const isValid = label.trim().length > 0;
  const backHref = `#/tracks/${encodeURIComponent(track.id)}/integrations`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || submitting) return;

    setSubmitting(true);
    try {
      await createShare({
        track_id: track.id,
        label,
        range,
        timezone: formatUtcOffset(utcOffset),
      });
      onToast(t("shareCreatedToast"));
      window.location.hash = backHref;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <ResourceBreadcrumb
        name={track.name}
        href={`#/tracks/${encodeURIComponent(track.id)}`}
        color={track.color}
        parent={{ label: t("integrations"), href: backHref }}
        section={t("newShare")}
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="mb-3">
          <label htmlFor="share-label" className="form-label small fw-medium">
            <span>{t("shareLabel")}</span>
            <span className="text-danger ms-1">*</span>
          </label>
          <input
            id="share-label"
            type="text"
            className="form-control"
            placeholder={t("shareLabelPlaceholder")}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            autoFocus
            required
          />
        </div>

        <div className="row g-3 mb-4">
          <div className="col-12 col-sm-6">
            <div className="form-label small fw-medium">
              {t("shareRangeLabel")}
            </div>
            <div
              className="btn-group w-100"
              role="group"
              aria-label={t("shareRangeLabel")}
            >
              {CHART_RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={
                    range === r
                      ? "btn btn-secondary"
                      : "btn btn-outline-secondary"
                  }
                  aria-pressed={range === r}
                  onClick={() => setRange(r)}
                >
                  {RANGE_LABELS[r]()}
                </button>
              ))}
            </div>
          </div>

          <div className="col-12 col-sm-6">
            <div className="form-label small fw-medium">
              {t("shareTimezoneLabel")}
            </div>
            <div
              className="btn-group w-100"
              role="group"
              aria-label={t("shareTimezoneLabel")}
            >
              <button
                type="button"
                className="btn btn-outline-secondary flex-grow-0 px-3"
                aria-label="-1h"
                disabled={utcOffset <= MIN_UTC_OFFSET}
                onClick={() =>
                  setUtcOffset((prev) => Math.max(MIN_UTC_OFFSET, prev - 1))
                }
              >
                −
              </button>
              <span className="btn btn-outline-secondary disabled font-monospace text-body opacity-100 flex-grow-1">
                {formatUtcOffset(utcOffset)}
              </span>
              <button
                type="button"
                className="btn btn-outline-secondary flex-grow-0 px-3"
                aria-label="+1h"
                disabled={utcOffset >= MAX_UTC_OFFSET}
                onClick={() =>
                  setUtcOffset((prev) => Math.min(MAX_UTC_OFFSET, prev + 1))
                }
              >
                +
              </button>
            </div>
          </div>
        </div>

        <FormActions
          cancelHref={backHref}
          submitLabel={t("createShare")}
          disabled={!isValid}
          submitting={submitting}
        />
      </form>
    </section>
  );
}
