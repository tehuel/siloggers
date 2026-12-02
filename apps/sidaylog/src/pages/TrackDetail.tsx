import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ConfirmModal,
  Icon,
  Pagination,
  WebhooksSection,
} from "@siloggers/core/ui";
import {
  deleteEntry,
  deleteTrack,
  deleteWebhook,
  localDb,
  type EntryRecord,
  type WebhookRecord,
} from "../db.ts";
import { t } from "../i18n/es.ts";
import { getTrackIcon, getTrackTypeLabel } from "../types.ts";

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
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget>(null);
  const track = useLiveQuery(
    async () => {
      const found = await localDb.tracks.get(trackId);
      return found && found.deleted === 0 ? found : null;
    },
    [trackId],
    undefined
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
    [trackId],
    [] as EntryRecord[]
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

  if (track === undefined) {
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
  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pagedEntries = entries.slice(start, start + PAGE_SIZE);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2">
            {track.color && (
              <span
                className="rounded-circle flex-shrink-0 d-inline-block"
                style={{
                  width: "0.875rem",
                  height: "0.875rem",
                  backgroundColor: track.color,
                }}
              />
            )}
            <h1 className="h4 mb-0 fw-semibold">{track.name}</h1>
            <span className="text-body-secondary lh-1" title={typeLabel}>
              <Icon name={icon} className="fs-5" />
            </span>
          </div>
          {track.description && (
            <p className="text-body-secondary mb-0 mt-1">{track.description}</p>
          )}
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
          <p className="text-body-secondary small mt-2 mb-0 text-end">
            {t("entriesCount", entries.length)}
          </p>
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            ariaLabel={t("entriesHeading")}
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
