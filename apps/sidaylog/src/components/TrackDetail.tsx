import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ConfirmModal, Icon } from "@siloggers/core/ui";
import { deleteEntry, deleteTrack, localDb, type EntryRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { getTrackIcon, getTrackTypeLabel } from "../types.ts";
import { LogEntryModal } from "./LogEntryModal.tsx";
import { TrackFormModal } from "./TrackFormModal.tsx";
import { WebhooksModal } from "./WebhooksModal.tsx";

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

export function TrackDetail({ trackId, onToast }: TrackDetailProps) {
  const [logOpen, setLogOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [webhooksOpen, setWebhooksOpen] = useState(false);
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
      return rows.slice(0, 100);
    },
    [trackId],
    [] as EntryRecord[]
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
          <button
            type="button"
            className="btn btn-link btn-sm text-body-secondary text-decoration-none px-2 d-flex align-items-center gap-1"
            onClick={() => setWebhooksOpen(true)}
          >
            <Icon name="link-45deg" />
            <span>{t("webhooks")}</span>
          </button>
          <button
            type="button"
            className="btn btn-link btn-sm text-body-secondary text-decoration-none px-2 d-flex align-items-center gap-1"
            onClick={() => setEditOpen(true)}
          >
            <Icon name="pencil" />
            <span>{t("editTrack")}</span>
          </button>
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

          <button
            type="button"
            className="btn btn-primary btn-sm d-flex align-items-center gap-1"
            onClick={() => setLogOpen(true)}
          >
            <Icon name="plus-lg" />
            <span>{t("logEntryTitle")}</span>
          </button>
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
            {entries.map((entry) => (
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
          </>
        )}
      </div>

      <LogEntryModal
        track={track}
        open={logOpen}
        onClose={() => setLogOpen(false)}
        onToast={onToast}
      />

      <TrackFormModal
        track={track}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onToast={onToast}
      />

      <WebhooksModal
        track={track}
        open={webhooksOpen}
        onClose={() => setWebhooksOpen(false)}
        onToast={onToast}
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
