import React, { useEffect, useRef, useState } from "react";
import { t } from "../i18n/es.ts";
import { Modal, ModalSubmitButton } from "./Modal.tsx";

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
    return () => cancelAnimationFrame(frame);
  }, [open]);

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
    <Modal
      open={open}
      onClose={onClose}
      title={t("confirmTitle")}
      titleId="confirmModalLabel"
      titleClassName="modal-title h6"
      size="sm"
      disableClose={submitting}
    >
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
        <ModalSubmitButton
          label={t("deleteAction")}
          submitting={submitting}
          variant="danger"
          size="sm"
          type="button"
          buttonRef={confirmBtnRef}
          onClick={() => void handleConfirm()}
        />
      </div>
    </Modal>
  );
}
