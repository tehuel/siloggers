import React, { useEffect, useRef, useState } from "react";
import { t } from "../i18n/es.ts";

interface ConfirmModalProps {
  open: boolean;
  question: string;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

export function ConfirmModal({
  open,
  question,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => confirmBtnRef.current?.focus());
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        className="modal-backdrop fade show"
        onClick={() => {
          if (!submitting) onClose();
        }}
      />
      <div
        className="modal fade show d-block"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmModalLabel"
        onClick={(e) => {
          if (e.target === e.currentTarget && !submitting) onClose();
        }}
      >
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content border-0">
            <div className="modal-header border-0 pb-0">
              <h5 className="modal-title h6" id="confirmModalLabel">
                {t("confirmTitle")}
              </h5>
              <button
                type="button"
                className="btn-close"
                aria-label={t("close")}
                disabled={submitting}
                onClick={onClose}
              />
            </div>

            <div className="modal-body py-3">
              <p className="mb-0">{question}</p>
            </div>

            <div className="modal-footer border-0 pt-0">
              <button
                type="button"
                className="btn btn-link text-secondary text-decoration-none btn-sm"
                disabled={submitting}
                onClick={onClose}
              >
                {t("cancel")}
              </button>
              <button
                ref={confirmBtnRef}
                type="button"
                className="btn btn-danger btn-sm d-flex align-items-center gap-2"
                disabled={submitting}
                onClick={() => void handleConfirm()}
              >
                {submitting && (
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                )}
                <span>{t("deleteAction")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
