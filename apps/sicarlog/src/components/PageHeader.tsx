import React from "react";

interface PageHeaderProps {
  title: string;
  actionHref?: string;
  actionLabel?: string;
  actionVariant?: "primary" | "cancel";
}

export function PageHeader({
  title,
  actionHref,
  actionLabel,
  actionVariant = "primary",
}: PageHeaderProps) {
  return (
    <div className="d-flex justify-content-between align-items-center mb-3">
      <h2 className="h6 mb-0 fw-medium text-body-secondary">{title}</h2>
      {actionHref && actionLabel && (
        <a
          href={actionHref}
          className={
            actionVariant === "cancel"
              ? "btn btn-sm btn-link text-secondary text-decoration-none"
              : "btn btn-sm btn-primary"
          }
        >
          {actionLabel}
        </a>
      )}
    </div>
  );
}
