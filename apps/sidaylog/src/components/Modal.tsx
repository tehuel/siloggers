import React, { useEffect } from "react";
import { t } from "../i18n/es.ts";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  titleId: string;
  size?: "sm" | "lg";
  titleClassName?: string;
  disableClose?: boolean;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  titleId,
  size,
  titleClassName = "modal-title",
  disableClose = false,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !disableClose) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, disableClose, onClose]);

  if (!open) return null;

  const dialogSizeClass = size ? `modal-${size}` : "";

  return (
    <>
      <div
        className="modal-backdrop fade show"
        onClick={() => {
          if (!disableClose) onClose();
        }}
      />
      <div
        className="modal fade show d-block"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => {
          if (e.target === e.currentTarget && !disableClose) onClose();
        }}
      >
        <div className={`modal-dialog modal-dialog-centered ${dialogSizeClass}`.trim()}>
          <div className="modal-content border-0">
            <div className="modal-header border-0 pb-0">
              <h5 className={titleClassName} id={titleId}>
                {title}
              </h5>
              <button
                type="button"
                className="btn-close"
                aria-label={t("close")}
                disabled={disableClose}
                onClick={onClose}
              />
            </div>
            {children}
          </div>
        </div>
      </div>
    </>
  );
}

interface ModalSubmitButtonProps {
  label: string;
  submitting: boolean;
  disabled?: boolean;
  variant?: "primary" | "danger";
  size?: "sm";
  type?: "submit" | "button";
  buttonRef?: React.Ref<HTMLButtonElement>;
  onClick?: () => void;
}

export function ModalSubmitButton({
  label,
  submitting,
  disabled = false,
  variant = "primary",
  size,
  type = "submit",
  buttonRef,
  onClick,
}: ModalSubmitButtonProps) {
  const sizeClass = size ? `btn-${size}` : "";
  return (
    <button
      ref={buttonRef}
      type={type}
      className={`btn btn-${variant} ${sizeClass} d-flex align-items-center gap-2`.trim()}
      disabled={submitting || disabled}
      onClick={onClick}
    >
      {submitting && (
        <span
          className="spinner-border spinner-border-sm"
          role="status"
          aria-hidden="true"
        />
      )}
      <span>{label}</span>
    </button>
  );
}
