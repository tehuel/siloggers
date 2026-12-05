import React from "react";
import { ColorDot, Icon } from "@siloggers/core/ui";
import type { TrackRecord } from "../db.ts";

export interface TrackBreadcrumbProps {
  track: Pick<TrackRecord, "id" | "name" | "color">;
  parent?: {
    label: string;
    href: string;
  };
  section: string;
}

export function TrackBreadcrumb({
  track,
  parent,
  section,
}: TrackBreadcrumbProps) {
  const trackHref = `#/tracks/${encodeURIComponent(track.id)}`;

  return (
    <nav aria-label="breadcrumb" className="mb-4">
      <div className="d-flex align-items-center gap-2 min-w-0 flex-wrap">
        <a
          href={trackHref}
          className="d-inline-flex align-items-center gap-2 min-w-0 text-body text-decoration-none"
        >
          <ColorDot color={track.color} size="0.875rem" />
          <span className="h4 mb-0 fw-semibold text-truncate">
            {track.name}
          </span>
        </a>
        {parent && (
          <>
            <Icon
              name="chevron-right"
              className="text-body-tertiary small flex-shrink-0"
            />
            <a
              href={parent.href}
              className="h4 mb-0 fw-normal text-body-secondary text-decoration-none"
            >
              {parent.label}
            </a>
          </>
        )}
        <Icon
          name="chevron-right"
          className="text-body-tertiary small flex-shrink-0"
        />
        <h1 className="h4 mb-0 fw-normal text-body-secondary">{section}</h1>
      </div>
    </nav>
  );
}
