import React, { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Icon, PageHeader } from "@siloggers/core/ui";
import { createTrack, localDb, updateTrack } from "../db.ts";
import { t } from "../i18n/es.ts";
import {
  getTrackTypeLabel,
  TRACK_COLORS,
  TRACK_TYPES,
  type TrackType,
} from "../types.ts";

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
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!track) return;
    setName(track.name);
    setType(track.type);
    setColor(track.color ?? null);
    setDescription(track.description ?? "");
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
        });
        onToast(t("trackUpdatedToast"));
        window.location.hash = `#/tracks/${encodeURIComponent(track.id)}`;
      } else {
        await createTrack({
          name: trimmed,
          type,
          color,
          description,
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

        <div className="mb-3">
          <label className="form-label small fw-medium d-block">
            {t("trackColorLabel")}
          </label>
          <div
            className="btn-group w-100"
            role="group"
            aria-label={t("trackColorLabel")}
          >
            <input
              type="radio"
              className="btn-check"
              name="trackColor"
              id="track-color-none"
              value=""
              checked={color === null}
              onChange={() => setColor(null)}
            />
            <label
              className="btn btn-outline-secondary d-flex align-items-center justify-content-center py-2"
              htmlFor="track-color-none"
              title={t("trackColorNone")}
            >
              <Icon name="slash-circle" />
            </label>
            {TRACK_COLORS.map((c) => (
              <React.Fragment key={c.value}>
                <input
                  type="radio"
                  className="btn-check"
                  name="trackColor"
                  id={`track-color-${c.value.slice(1)}`}
                  value={c.value}
                  checked={color === c.value}
                  onChange={() => setColor(c.value)}
                />
                <label
                  className="btn btn-outline-secondary d-flex align-items-center justify-content-center py-2"
                  htmlFor={`track-color-${c.value.slice(1)}`}
                  title={c.label}
                >
                  <span
                    className="rounded-circle d-inline-block"
                    style={{
                      width: "1rem",
                      height: "1rem",
                      backgroundColor: c.value,
                    }}
                  />
                </label>
              </React.Fragment>
            ))}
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
