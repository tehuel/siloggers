import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { EmptyState, FormActions, ResourceBreadcrumb } from "@siloggers/core/ui";
import { createWebhook, localDb } from "../db.ts";
import { t } from "../i18n/index.ts";

interface AddWebhookPageProps {
  trackId: string;
  onToast: (message: string) => void;
}

export function AddWebhookPage({ trackId, onToast }: AddWebhookPageProps) {
  const track = useLiveQuery(
    async () => {
      const found = await localDb.tracks.get(trackId);
      return found && found.deleted === 0 ? found : null;
    },
    [trackId],
    undefined
  );

  const [label, setLabel] = useState("");
  const [defaultValue, setDefaultValue] = useState("");
  const [defaultNote, setDefaultNote] = useState("");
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

  const isNumeric = track.type === "numeric";
  const parsedValue =
    defaultValue.trim() === "" ? null : Number(defaultValue.trim());
  const valueValid =
    !isNumeric || parsedValue === null || Number.isFinite(parsedValue);
  const isValid = label.trim().length > 0 && valueValid;
  const backHref = `#/tracks/${encodeURIComponent(track.id)}/integrations`;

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
        section={t("newWebhook")}
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="card border-0 bg-body rounded-3 card-body p-4"
      >
        <div className="mb-3">
          <label htmlFor="webhook-label" className="form-label small fw-medium">
            <span>{t("webhookLabel")}</span>
            <span className="text-danger ms-1">*</span>
          </label>
          <input
            id="webhook-label"
            type="text"
            className="form-control"
            placeholder={t("webhookLabelPlaceholder")}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            autoFocus
            required
          />
        </div>

        {isNumeric && (
          <div className="mb-3">
            <label
              htmlFor="webhook-default-value"
              className="form-label small fw-medium"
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

        <div className="mb-3">
          <label
            htmlFor="webhook-default-note"
            className="form-label small fw-medium"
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

        <FormActions
          cancelHref={backHref}
          submitLabel={t("createWebhook")}
          disabled={!isValid}
          submitting={submitting}
        />
      </form>
    </section>
  );
}
