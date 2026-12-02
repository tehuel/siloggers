import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ConfirmModal, Icon } from "@siloggers/core/ui";
import { deleteWebhook, localDb, type WebhookRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { WebhookFormModal } from "./WebhookFormModal.tsx";

interface TrackWebhooksProps {
  trackId: string;
  onToast: (message: string) => void;
}

function buildWebhookUrl(token: string): string {
  return `${window.location.origin}/api/hooks/${token}`;
}

export function TrackWebhooks({ trackId, onToast }: TrackWebhooksProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WebhookRecord | null>(null);

  const track = useLiveQuery(
    async () => {
      const found = await localDb.tracks.get(trackId);
      return found && found.deleted === 0 ? found : null;
    },
    [trackId],
    undefined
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

  const handleCopy = async (token: string) => {
    await navigator.clipboard.writeText(buildWebhookUrl(token));
    onToast(t("linkCopied"));
  };

  return (
    <div>
      <div className="mb-4">
        <a
          href={`#/tracks/${encodeURIComponent(track.id)}`}
          className="btn btn-link btn-sm text-body-secondary text-decoration-none p-0 mb-2 d-inline-block"
        >
          {t("backAction")}
        </a>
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
        </div>
      </div>

      <div className="mb-4">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
          <h2 className="h6 mb-0 fw-medium text-body-secondary">
            {t("webhooks")}
          </h2>

          <button
            type="button"
            className="btn btn-primary btn-sm d-flex align-items-center gap-1"
            onClick={() => setCreateOpen(true)}
          >
            <Icon name="plus-lg" />
            <span>{t("newWebhook")}</span>
          </button>
        </div>

        {webhooks.length === 0 ? (
          <div className="card text-center text-body-secondary py-5 border-0 rounded-3 bg-body">
            <div className="d-flex flex-column align-items-center">
              <Icon
                name="link-45deg"
                className="fs-1 d-block mb-2 text-body-tertiary mx-auto"
              />
              <p className="small mb-0">{t("noWebhooks")}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="list-group list-group-flush rounded-3 overflow-hidden">
              {webhooks.map((wh) => {
                const summaryParts: string[] = [];
                if (wh.default_value !== null && wh.default_value !== undefined) {
                  summaryParts.push(`${t("valueLabel")}: ${wh.default_value}`);
                }
                if (wh.default_note) {
                  summaryParts.push(`${t("noteLabel")}: ${wh.default_note}`);
                }

                return (
                  <div
                    key={wh.id}
                    className="list-group-item border-0 p-3 d-flex justify-content-between align-items-center gap-3"
                  >
                    <div className="min-w-0">
                      <div className="fw-medium text-truncate">{wh.label}</div>
                      {summaryParts.length > 0 && (
                        <div className="text-body-secondary small text-truncate">
                          {summaryParts.join(" · ")}
                        </div>
                      )}
                      {wh.synced === 0 && (
                        <div className="text-warning-emphasis small">
                          {t("pendingSync")}
                        </div>
                      )}
                    </div>

                    <div className="d-flex align-items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        className="btn btn-link btn-sm text-body-secondary text-decoration-none p-1 lh-1"
                        title={t("copyLink")}
                        aria-label={t("copyLink")}
                        onClick={() => void handleCopy(wh.token)}
                      >
                        <Icon name="clipboard" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-link btn-sm link-danger text-decoration-none p-1 lh-1"
                        title={t("deleteWebhook")}
                        aria-label={t("deleteWebhook")}
                        onClick={() => setDeleteTarget(wh)}
                      >
                        <Icon name="trash3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-body-secondary small mt-2 mb-0 text-end">
              {t("webhooksCount", webhooks.length)}
            </p>
          </>
        )}
      </div>

      <WebhookFormModal
        track={track}
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onToast={onToast}
      />

      <ConfirmModal
        open={deleteTarget !== null}
        question={
          deleteTarget ? t("confirmDeleteWebhook", deleteTarget.label) : ""
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteWebhook(deleteTarget.id);
          onToast(t("webhookDeletedToast"));
        }}
      />
    </div>
  );
}
