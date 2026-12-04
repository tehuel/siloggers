import React, { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useClickOutside, useEscapeKey } from "@siloggers/core/hooks";
import {
  ColorDot,
  ConfirmModal,
  Icon,
  Pagination,
  WebhooksSection,
  type IconName,
} from "@siloggers/core/ui";
import {
  deleteEntry,
  deleteTrack,
  deleteWebhook,
  localDb,
  updateTrackChartMode,
  updateTrackChartRange,
  type TrackChartField,
  type WebhookRecord,
} from "../db.ts";
import { t } from "../i18n/es.ts";
import {
  CHART_MODES,
  CHART_RANGES,
  defaultChartMode,
  getTrackIcon,
  getTrackTypeLabel,
  parseChartMode,
  parseChartRange,
  type ChartMode,
  type ChartRange,
} from "../types.ts";
import { TrackChart } from "../components/TrackChart.tsx";

const DETAIL_CHART_HEIGHT = 100;

const CHART_MODE_META: Record<ChartMode, { icon: IconName; label: () => string }> = {
  grid: { icon: "grid-3x3-gap", label: () => t("chartModeGrid") },
  bars: { icon: "bar-chart", label: () => t("chartModeBars") },
  line: { icon: "graph-up", label: () => t("chartModeLine") },
};

const CHART_RANGE_LABELS: Record<ChartRange, () => string> = {
  "7d": () => t("chartRange7d"),
  "30d": () => t("chartRange30d"),
  "12m": () => t("chartRange12m"),
};

const RANGE_TO_FIELD: Record<ChartRange, TrackChartField> = {
  "7d": "chart_7d",
  "30d": "chart_30d",
  "12m": "chart_12m",
};

function formatEntryDate(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return date.toLocaleString("es-AR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface TrackDetailProps {
  trackId: string;
  onToast: (message: string) => void;
}

type ConfirmTarget =
  | { type: "track" }
  | { type: "entry"; entryId: string }
  | null;

const PAGE_SIZE = 10;

export function TrackDetail({ trackId, onToast }: TrackDetailProps) {
  const [page, setPage] = useState(1);
  const [chartMenuOpen, setChartMenuOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget>(null);
  const chartMenuRef = useRef<HTMLDivElement>(null);

  useClickOutside(chartMenuRef, chartMenuOpen, () => setChartMenuOpen(false));
  useEscapeKey(chartMenuOpen, () => setChartMenuOpen(false));
  const track = useLiveQuery(
    async () => {
      const found = await localDb.tracks.get(trackId);
      return found && found.deleted === 0 ? found : null;
    },
    [trackId]
  );

  const entries = useLiveQuery(
    async () => {
      const rows = await localDb.entries
        .where("track_id")
        .equals(trackId)
        .filter((e) => e.deleted === 0)
        .toArray();
      rows.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      return rows;
    },
    [trackId]
  );

  const webhooks = useLiveQuery(
    async () => {
      const rows = await localDb.webhooks
        .where("track_id")
        .equals(trackId)
        .filter((w) => w.deleted === 0)
        .toArray();
      rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return rows;
    },
    [trackId],
    [] as WebhookRecord[]
  );

  if (track === undefined || entries === undefined) {
    return null;
  }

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

  const icon = getTrackIcon(track.type);
  const typeLabel = getTrackTypeLabel(track.type);
  const range: ChartRange = parseChartRange(track.chart_range);
  const fallbackMode = defaultChartMode(track.type);
  const activeMode: ChartMode = parseChartMode(
    track[RANGE_TO_FIELD[range]],
    fallbackMode
  );

  const handleSelectRange = (nextRange: ChartRange) => {
    void updateTrackChartRange(track.id, nextRange);
  };

  const handleSelectMode = (nextMode: ChartMode) => {
    void updateTrackChartMode(track.id, RANGE_TO_FIELD[range], nextMode);
  };

  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pagedEntries = entries.slice(start, start + PAGE_SIZE);

  return (
    <div>
      <div className="mb-4">
        <div className="d-flex justify-content-between align-items-start gap-3">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <ColorDot color={track.color} size="0.875rem" />
            <h1 className="h4 mb-0 fw-semibold">{track.name}</h1>
            <span className="text-body-secondary lh-1" title={typeLabel}>
              <Icon name={icon} className="fs-5" />
            </span>
          </div>

          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <a
              href={`#/tracks/${encodeURIComponent(track.id)}/edit`}
              className="btn btn-link btn-sm text-body-secondary text-decoration-none px-2 d-flex align-items-center gap-1"
            >
              <Icon name="pencil" />
              <span>{t("editTrack")}</span>
            </a>
            <button
              type="button"
              className="btn btn-link btn-sm text-danger text-decoration-none px-2 d-flex align-items-center gap-1"
              onClick={() => setConfirmTarget({ type: "track" })}
            >
              <Icon name="trash3" />
              <span>{t("deleteAction")}</span>
            </button>
          </div>
        </div>

        {track.description && (
          <p className="text-body-secondary mb-0 mt-1">{track.description}</p>
        )}
      </div>

      <div className="mb-4 position-relative chart-card">
        <div
          ref={chartMenuRef}
          className="position-absolute top-0 end-0"
          style={{ zIndex: 10 }}
        >
          <button
            type="button"
            className={`btn btn-sm btn-link text-body-secondary text-decoration-none p-1 lh-1 bg-body bg-opacity-75 rounded-2 chart-card-trigger${chartMenuOpen ? " is-open" : ""}`}
            aria-label={t("chartOptionsLabel")}
            aria-expanded={chartMenuOpen}
            aria-haspopup="menu"
            title={t("chartOptionsLabel")}
            onClick={() => setChartMenuOpen((open) => !open)}
          >
            <Icon name="three-dots-vertical" />
          </button>

          {chartMenuOpen && (
            <div
              role="menu"
              className="card shadow-sm border bg-body rounded-3 p-2 position-absolute end-0 mt-1"
              style={{ minWidth: "10.5rem" }}
            >
              <div className="mb-2">
                <div className="text-body-secondary small mb-1 px-1">
                  {t("chartRangeLabel")}
                </div>
                <div
                  className="btn-group btn-group-sm w-100"
                  role="group"
                  aria-label={t("chartRangeLabel")}
                >
                  {CHART_RANGES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={
                        range === r
                          ? "btn btn-sm btn-secondary"
                          : "btn btn-sm btn-outline-secondary"
                      }
                      aria-pressed={range === r}
                      onClick={() => handleSelectRange(r)}
                    >
                      {CHART_RANGE_LABELS[r]()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-body-secondary small mb-1 px-1">
                  {t("chartModeLabel")}
                </div>
                <div
                  className="btn-group btn-group-sm w-100"
                  role="group"
                  aria-label={t("chartModeLabel")}
                >
                  {CHART_MODES.map((m) => {
                    const meta = CHART_MODE_META[m];
                    const label = meta.label();
                    return (
                      <button
                        key={m}
                        type="button"
                        className={
                          activeMode === m
                            ? "btn btn-sm btn-secondary d-flex align-items-center justify-content-center"
                            : "btn btn-sm btn-outline-secondary d-flex align-items-center justify-content-center"
                        }
                        aria-label={label}
                        aria-pressed={activeMode === m}
                        title={label}
                        onClick={() => handleSelectMode(m)}
                      >
                        <Icon name={meta.icon} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <TrackChart
          track={track}
          entries={entries}
          mode={activeMode}
          range={range}
          height={DETAIL_CHART_HEIGHT}
        />
      </div>

      <div className="mb-4">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
          <h2 className="h6 mb-0 fw-medium text-body-secondary">
            {t("entriesHeading")}
          </h2>

          <a
            href={`#/tracks/${encodeURIComponent(track.id)}/entries/new`}
            className="btn btn-primary btn-sm d-flex align-items-center gap-1"
          >
            <Icon name="plus-lg" />
            <span>{t("logEntryTitle")}</span>
          </a>
        </div>

        {entries.length === 0 ? (
          <div className="card text-center text-body-secondary py-5 border-0 rounded-3 bg-body">
            <div className="d-flex flex-column align-items-center">
              <Icon name="activity" className="fs-1 d-block mb-2 text-body-tertiary mx-auto" />
              <h3 className="h6 fw-semibold mb-0">{t("noEntriesTitle")}</h3>
            </div>
          </div>
        ) : (
          <>
            <div className="list-group list-group-flush rounded-3 overflow-hidden">
            {pagedEntries.map((entry) => (
              <div
                key={entry.id}
                className="list-group-item border-0 p-3 d-flex justify-content-between align-items-center gap-3"
              >
                <div className="d-flex align-items-center gap-3 flex-grow-1 min-w-0 flex-wrap">
                  <time dateTime={entry.timestamp} className="text-body-secondary small">
                    {formatEntryDate(entry.timestamp)}
                  </time>
                  {entry.value !== null && entry.value !== undefined && (
                    <span className="font-monospace fw-semibold">{entry.value}</span>
                  )}
                  {entry.note && <span className="text-break">{entry.note}</span>}
                </div>

                <button
                  type="button"
                  className="btn btn-link link-danger p-1 text-decoration-none lh-1 flex-shrink-0"
                  title={t("deleteEntryLabel")}
                  aria-label={t("deleteEntryLabel")}
                  onClick={() => setConfirmTarget({ type: "entry", entryId: entry.id })}
                >
                  <Icon name="trash3" />
                </button>
              </div>
            ))}
          </div>
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            ariaLabel={t("entriesHeading")}
            countLabel={t("entriesCount", entries.length)}
            onPageChange={setPage}
          />
          </>
        )}
      </div>

      <WebhooksSection
        items={webhooks.map((wh) => {
          const parts: string[] = [];
          if (wh.default_value !== null && wh.default_value !== undefined) {
            parts.push(`${t("valueLabel")}: ${wh.default_value}`);
          }
          if (wh.default_note) {
            parts.push(`${t("noteLabel")}: ${wh.default_note}`);
          }
          return {
            id: wh.id,
            label: wh.label,
            token: wh.token,
            summary: parts.join(" · ") || undefined,
            synced: wh.synced,
          };
        })}
        createHref={`#/tracks/${encodeURIComponent(track.id)}/webhooks/new`}
        onDelete={deleteWebhook}
        onToast={onToast}
        deletedToast={t("webhookDeletedToast")}
      />

      <ConfirmModal
        open={confirmTarget !== null}
        question={
          confirmTarget?.type === "track"
            ? t("confirmDeleteTrack", track.name)
            : t("confirmDeleteEntry")
        }
        onClose={() => setConfirmTarget(null)}
        onConfirm={async () => {
          if (!confirmTarget) return;
          if (confirmTarget.type === "track") {
            await deleteTrack(track.id);
            onToast(t("trackDeletedToast"));
            window.location.hash = "#/";
          } else {
            await deleteEntry(confirmTarget.entryId);
            onToast(t("entryDeletedToast"));
          }
        }}
      />
    </div>
  );
}
