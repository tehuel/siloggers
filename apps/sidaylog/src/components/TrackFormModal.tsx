import React, { useEffect, useRef, useState } from "react";
import { createTrack, updateTrack, type TrackRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import {
  getTrackTypeLabel,
  TRACK_COLORS,
  TRACK_TYPES,
  type TrackType,
} from "../types.ts";
import { Icon } from "./Icon.tsx";
import { Modal, ModalSubmitButton } from "./Modal.tsx";

interface TrackFormModalProps {
  open: boolean;
  onClose: () => void;
  track?: TrackRecord;
  onToast?: (message: string) => void;
}

export function TrackFormModal({
  open,
  onClose,
  track,
  onToast,
}: TrackFormModalProps) {
  const isEdit = Boolean(track);
  const [name, setName] = useState("");
  const [type, setType] = useState<TrackType>("habit");
  const [color, setColor] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName(track?.name ?? "");
    setType(track?.type ?? "habit");
    setColor(track?.color ?? null);
    setDescription(track?.description ?? "");
    const frame = requestAnimationFrame(() => nameRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open, track]);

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
        onToast?.(t("trackUpdatedToast"));
      } else {
        await createTrack({
          name: trimmed,
          type,
          color,
          description,
        });
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? t("editTrackTitle") : t("createTrackTitle")}
      titleId="trackFormModalLabel"
    >
      <form onSubmit={(e) => void handleSubmit(e)}>
        <div className="modal-body p-4">
          <div className="mb-3">
            <label htmlFor="track-name" className="form-label fw-medium">
              <span>{t("trackNameLabel")}</span>
              <span className="text-danger ms-1">*</span>
            </label>
            <input
              ref={nameRef}
              id="track-name"
              type="text"
              className="form-control"
              placeholder={t("trackNamePlaceholder")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {!isEdit && (
            <div className="mb-3">
              <label className="form-label fw-medium d-block">
                {t("trackTypeLabel")}
              </label>
              <div className="btn-group w-100" role="group" aria-label={t("trackTypeLabel")}>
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
            <label className="form-label fw-medium d-block">
              {t("trackColorLabel")}
            </label>
            <div className="btn-group w-100" role="group" aria-label={t("trackColorLabel")}>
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

          <div className="mb-0">
            <label htmlFor="track-description" className="form-label fw-medium">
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
            label={isEdit ? t("saveChanges") : t("createTrackSubmit")}
            submitting={submitting}
            disabled={!name.trim()}
          />
        </div>
      </form>
    </Modal>
  );
}
