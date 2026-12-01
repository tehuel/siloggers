import React, { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Icon, Modal, ModalSubmitButton } from "@siloggers/core/ui";
import {
  createWebhook,
  deleteWebhook,
  localDb,
  type TrackRecord,
  type WebhookRecord,
} from "../db.ts";
import { t } from "../i18n/es.ts";

interface WebhooksModalProps {
  track: TrackRecord;
  open: boolean;
  onClose: () => void;
  onToast: (message: string) => void;
}

function buildWebhookUrl(token: string): string {
  return `${window.location.origin}/api/hooks/${token}`;
}

export function WebhooksModal({
  track,
  open,
  onClose,
  onToast,
}: WebhooksModalProps) {
  const [label, setLabel] = useState("");
  const [defaultValue, setDefaultValue] = useState("");
  const [defaultNote, setDefaultNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isNumeric = track.type === "numeric";

  const webhooks = useLiveQuery(
    async () => {
      const rows = await localDb.webhooks
        .where("track_id")
        .equals(track.id)
        .filter((w) => w.deleted === 0)
        .toArray();
      rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return rows;
    },
    [track.id],
    [] as WebhookRecord[]
  );

  useEffect(() => {
    if (!open) return;
    setLabel("");
    setDefaultValue("");
    setDefaultNote("");
  }, [open]);

  const parsedValue =
    defaultValue.trim() === "" ? null : Number(defaultValue.trim());
  const valueValid =
    !isNumeric || parsedValue === null || Number.isFinite(parsedValue);
  const canSubmit = label.trim().length > 0 && valueValid && !submitting;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    try {
      await createWebhook({
        track_id: track.id,
        label,
        default_value: isNumeric ? parsedValue : null,
        default_note: defaultNote.trim() || null,
      });
      setLabel("");
      setDefaultValue("");
      setDefaultNote("");
      onToast(t("webhookCreatedToast"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async (token: string) => {
    await navigator.clipboard.writeText(buildWebhookUrl(token));
    onToast(t("linkCopied"));
  };

  const handleDelete = async (id: string) => {
    await deleteWebhook(id);
    onToast(t("webhookDeletedToast"));
  };

  return (
    <Modal open={open} onClose={onClose} title={`${t("webhooks")} · ${track.name}`}>
      <div className="modal-body p-4">
        {webhooks.length === 0 ? (
          <p className="text-body-secondary small mb-4">{t("noWebhooks")}</p>
        ) : (
          <div className="list-group list-group-flush mb-4 border rounded-3 overflow-hidden">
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
                  className="list-group-item d-flex justify-content-between align-items-center gap-2 py-2 px-3"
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
                      className="btn btn-link btn-sm text-body-secondary text-decoration-none p-1"
                      title={t("copyLink")}
                      aria-label={t("copyLink")}
                      onClick={() => void handleCopy(wh.token)}
                    >
                      <Icon name="clipboard" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-link btn-sm link-danger text-decoration-none p-1"
                      title={t("deleteWebhook")}
                      aria-label={t("deleteWebhook")}
                      onClick={() => void handleDelete(wh.id)}
                    >
                      <Icon name="trash3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <form onSubmit={(e) => void handleCreate(e)}>
          <div className="mb-3">
            <label htmlFor="webhook-label" className="form-label fw-medium small">
              <span>{t("webhookLabel")}</span>
              <span className="text-danger ms-1">*</span>
            </label>
            <input
              id="webhook-label"
              type="text"
              className="form-control form-control-sm"
              placeholder={t("webhookLabelPlaceholder")}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              required
            />
          </div>

          {isNumeric && (
            <div className="mb-3">
              <label
                htmlFor="webhook-default-value"
                className="form-label fw-medium small"
              >
                {t("webhookDefaultValueLabel")}
              </label>
              <input
                id="webhook-default-value"
                type="number"
                step="any"
                className="form-control form-control-sm"
                placeholder={t("valuePlaceholder")}
                value={defaultValue}
                onChange={(e) => setDefaultValue(e.target.value)}
              />
            </div>
          )}

          <div className="mb-3">
            <label
              htmlFor="webhook-default-note"
              className="form-label fw-medium small"
            >
              {t("webhookDefaultNoteLabel")}
            </label>
            <input
              id="webhook-default-note"
              type="text"
              className="form-control form-control-sm"
              placeholder={t("noteOptionalPlaceholder")}
              value={defaultNote}
              onChange={(e) => setDefaultNote(e.target.value)}
            />
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-link btn-sm text-secondary text-decoration-none"
              onClick={onClose}
            >
              {t("close")}
            </button>
            <ModalSubmitButton
              label={t("createWebhook")}
              submitting={submitting}
              disabled={!canSubmit}
              size="sm"
            />
          </div>
        </form>
      </div>
    </Modal>
  );
}
