import React from "react";

interface PageHeaderProps {
  title: string;
  actionHref?: string;
  actionLabel?: string;
}

export function PageHeader({
  title,
  actionHref,
  actionLabel,
}: PageHeaderProps) {
  return (
    <div className="d-flex justify-content-between align-items-center mb-3">
      <h2 className="h6 mb-0 fw-medium text-body-secondary">{title}</h2>
      {actionHref && actionLabel && (
        <a href={actionHref} className="btn btn-sm btn-primary">
          {actionLabel}
        </a>
      )}
    </div>
  );
}
