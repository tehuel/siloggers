import React, { useEffect, useRef, useState } from "react";
import { Modal, ModalSubmitButton } from "@siloggers/core/ui";
import { createWebhook, type TrackRecord } from "../db.ts";
import { t } from "../i18n/es.ts";

interface WebhookFormModalProps {
  track: TrackRecord;
  open: boolean;
  onClose: () => void;
  onToast: (message: string) => void;
}

export function WebhookFormModal({
  track,
  open,
  onClose,
  onToast,
}: WebhookFormModalProps) {
  const [label, setLabel] = useState("");
  const [defaultValue, setDefaultValue] = useState("");
  const [defaultNote, setDefaultNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const labelRef = useRef<HTMLInputElement>(null);

  const isNumeric = track.type === "numeric";

  useEffect(() => {
    if (!open) return;
    setLabel("");
    setDefaultValue("");
    setDefaultNote("");
    const frame = requestAnimationFrame(() => labelRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const parsedValue =
    defaultValue.trim() === "" ? null : Number(defaultValue.trim());
  const valueValid =
    !isNumeric || parsedValue === null || Number.isFinite(parsedValue);
  const isValid = label.trim().length > 0 && valueValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || submitting) return;

    setSubmitting(true);
    try {
      await createWebhook({
        track_id: track.id,
        label,
        default_value: isNumeric ? parsedValue : null,
        default_note: defaultNote.trim() || null,
      });
      onToast(t("webhookCreatedToast"));
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={t("newWebhook")}>
      <form onSubmit={(e) => void handleSubmit(e)}>
        <div className="modal-body p-4">
          <div className="mb-3">
            <label htmlFor="webhook-label" className="form-label fw-medium">
              <span>{t("webhookLabel")}</span>
              <span className="text-danger ms-1">*</span>
            </label>
            <input
              ref={labelRef}
              id="webhook-label"
              type="text"
              className="form-control"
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
                className="form-label fw-medium"
              >
                {t("webhookDefaultValueLabel")}
              </label>
              <input
                id="webhook-default-value"
                type="number"
                step="any"
                className="form-control"
                placeholder={t("valuePlaceholder")}
                value={defaultValue}
                onChange={(e) => setDefaultValue(e.target.value)}
              />
            </div>
          )}

          <div className="mb-0">
            <label
              htmlFor="webhook-default-note"
              className="form-label fw-medium"
            >
              {t("webhookDefaultNoteLabel")}
            </label>
            <input
              id="webhook-default-note"
              type="text"
              className="form-control"
              placeholder={t("noteOptionalPlaceholder")}
              value={defaultNote}
              onChange={(e) => setDefaultNote(e.target.value)}
            />
          </div>
        </div>

        <div className="modal-footer border-0 pt-0">
          <button
            type="button"
            className="btn btn-link text-secondary text-decoration-none"
            onClick={onClose}
          >
            {t("cancel")}
          </button>
          <ModalSubmitButton
            label={t("createWebhook")}
            submitting={submitting}
            disabled={!isValid}
          />
        </div>
      </form>
    </Modal>
  );
}
