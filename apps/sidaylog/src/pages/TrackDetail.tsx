import { useMemo, useRef, useState } from "react";
import { format, isValid, parseISO } from "date-fns";
import { useLiveQuery } from "dexie-react-hooks";
import { useClickOutside, useEscapeKey } from "@siloggers/core/hooks";
import { getDateLocale, getFormattingLocale } from "@siloggers/core/i18n";
import { filterByTimeFrame, type TimeFrame } from "@siloggers/core/timeframe";
import {
  ColorDot,
  ConfirmModal,
  EmptyState,
  Icon,
  Pagination,
  ResourceActions,
  SummaryStrip,
  TimeFrameFilter,
  type IconName,
  type SummaryStripItem,
} from "@siloggers/core/ui";
import { roundChartTotal } from "../charts/aggregate.ts";
import {
  deleteEntry,
  deleteTrack,
  localDb,
  updateTrackChartMode,
  type TrackChartField,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import {
  CHART_MODES,
  defaultChartMode,
  getTrackIcon,
  getTrackTypeLabel,
  parseChartMode,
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

const RANGE_TO_FIELD: Record<ChartRange, TrackChartField> = {
  "7d": "chart_7d",
  "30d": "chart_30d",
  "12m": "chart_12m",
};

function formatEntryDate(timestamp: string): string {
  const parsed = parseISO(timestamp);
  if (!isValid(parsed)) return timestamp;
  return format(parsed, "MMM d, HH:mm", { locale: getDateLocale() });
}

function formatMetric(value: number): string {
  return roundChartTotal(value).toLocaleString(getFormattingLocale(), {
    maximumFractionDigits: 2,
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
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("all");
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

  const memberCount = useLiveQuery(
    async () =>
      localDb.track_members
        .where("track_id")
        .equals(trackId)
        .filter((m) => m.deleted === 0)
        .count(),
    [trackId],
    0
  );
  const isShared = memberCount > 0;

  const filteredEntries = useMemo(
    () =>
      entries
        ? filterByTimeFrame(entries, (e) => e.timestamp, timeFrame)
        : [],
    [entries, timeFrame]
  );

  const summaryItems = useMemo((): SummaryStripItem[] => {
    if (!track || filteredEntries.length === 0) return [];
    if (track.type === "numeric") {
      const nums = filteredEntries
        .map((e) => e.value)
        .filter(
          (v): v is number =>
            v !== null && v !== undefined && Number.isFinite(v)
        );
      if (nums.length === 0) return [];
      const sum = nums.reduce((acc, n) => acc + n, 0);
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      return [
        { label: t("summaryTotalLabel"), value: formatMetric(sum) },
        {
          label: t("summaryAverageLabel"),
          value: formatMetric(sum / nums.length),
        },
        {
          label: t("summaryMinMaxLabel"),
          value: `${formatMetric(min)} – ${formatMetric(max)}`,
        },
      ];
    }

    const activeDays = new Set<string>();
    for (const entry of filteredEntries) {
      const parsed = parseISO(entry.timestamp);
      if (isValid(parsed)) {
        activeDays.add(format(parsed, "yyyy-MM-dd"));
      }
    }
    return [
      { label: t("summaryActiveDaysLabel"), value: String(activeDays.size) },
      {
        label: t("summaryEntriesLabel"),
        value: String(filteredEntries.length),
      },
    ];
  }, [track, filteredEntries]);

  if (track === undefined || entries === undefined) {
    return null;
  }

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

  const icon = getTrackIcon(track.type);
  const typeLabel = getTrackTypeLabel(track.type);
  const chartRange: ChartRange = timeFrame === "all" ? "12m" : timeFrame;
  const fallbackMode = defaultChartMode(track.type);
  const activeMode: ChartMode = parseChartMode(
    track[RANGE_TO_FIELD[chartRange]],
    fallbackMode
  );

  const handleSelectMode = (nextMode: ChartMode) => {
    void updateTrackChartMode(track.id, RANGE_TO_FIELD[chartRange], nextMode);
  };

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEntries.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pagedEntries = filteredEntries.slice(start, start + PAGE_SIZE);

  return (
    <div>
      <div className="mb-3">
        <div className="d-flex justify-content-between align-items-start gap-3">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <ColorDot color={track.color} size="0.875rem" />
            <h1 className="h4 mb-0 fw-semibold">{track.name}</h1>
            <span className="text-body-secondary lh-1" title={typeLabel}>
              <Icon name={icon} className="fs-5" />
            </span>
            {isShared && (
              <span className="text-body-secondary lh-1" title={t("sharedBadge")}>
                <Icon name="people" />
              </span>
            )}
          </div>

          <ResourceActions
            integrationsHref={`#/tracks/${encodeURIComponent(track.id)}/integrations`}
            editHref={`#/tracks/${encodeURIComponent(track.id)}/edit`}
            onDelete={() => setConfirmTarget({ type: "track" })}
          />
        </div>

        {track.description && (
          <p className="text-body-secondary mb-0 mt-1">{track.description}</p>
        )}
      </div>

      <div className="mb-3">
        <TimeFrameFilter
          value={timeFrame}
          onChange={(next) => {
            setTimeFrame(next);
            setPage(1);
          }}
        />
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
          )}
        </div>

        <TrackChart
          track={track}
          entries={filteredEntries}
          mode={activeMode}
          range={chartRange}
          height={DETAIL_CHART_HEIGHT}
        />
      </div>

      {summaryItems.length > 0 && <SummaryStrip items={summaryItems} />}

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
          <EmptyState description={t("noEntriesTitle")} />
        ) : filteredEntries.length === 0 ? (
          <EmptyState description={t("noItemsInTimeFrame")} />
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
                    {isShared && entry.user_id && (
                      <span className="text-body-secondary small">
                        {entry.user_id}
                      </span>
                    )}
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
              countLabel={t("entriesCount", filteredEntries.length)}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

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
