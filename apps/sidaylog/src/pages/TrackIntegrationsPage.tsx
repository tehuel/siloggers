import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ConfirmModal, EmptyState, Icon } from "@siloggers/core/ui";
import { TrackBreadcrumb } from "../components/TrackBreadcrumb.tsx";
import {
  deleteShare,
  deleteWebhook,
  localDb,
  type ShareRecord,
  type WebhookRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import { parseChartRange, type ChartRange } from "../types.ts";

const RANGE_LABELS: Record<ChartRange, () => string> = {
  "7d": () => t("chartRange7d"),
  "30d": () => t("chartRange30d"),
  "12m": () => t("chartRange12m"),
};

interface IntegrationLinkUrl {
  format?: string;
  url: string;
  copyLabel: string;
}

interface IntegrationLinkItem {
  id: string;
  label: string;
  urls: readonly IntegrationLinkUrl[];
  summary?: string;
  synced?: number;
}

interface IntegrationSectionProps {
  title: string;
  description: string;
  createHref: string;
  createLabel: string;
  emptyText: string;
  deleteLabel: string;
  confirmDelete: (label: string) => string;
  deletedToast: string;
  items: readonly IntegrationLinkItem[];
  onDelete: (id: string) => Promise<void>;
  onToast: (message: string) => void;
}

function IntegrationSection({
  title,
  description,
  createHref,
  createLabel,
  emptyText,
  deleteLabel,
  confirmDelete,
  deletedToast,
  items,
  onDelete,
  onToast,
}: IntegrationSectionProps) {
  const [deleteTarget, setDeleteTarget] = useState<IntegrationLinkItem | null>(
    null
  );

  const handleCopy = async (url: string) => {
    if (!navigator.clipboard?.writeText) return;
    await navigator.clipboard.writeText(url);
    onToast(t("linkCopied"));
  };

  return (
    <div className="mb-4">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <h2 className="h6 mb-0 fw-medium text-body-secondary">{title}</h2>
        <a
          href={createHref}
          className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
        >
          <Icon name="plus-lg" />
          <span>{createLabel}</span>
        </a>
      </div>

      <p className="text-body-secondary small mb-3">{description}</p>

      {items.length === 0 ? (
        <EmptyState description={emptyText} />
      ) : (
        <div className="list-group list-group-flush rounded-3 overflow-hidden">
          {items.map((item) => (
            <div
              key={item.id}
              className="list-group-item border-0 p-3 d-flex justify-content-between align-items-center gap-3"
            >
              <div className="min-w-0 flex-grow-1">
                <div className="fw-medium text-truncate">{item.label}</div>
                {item.summary && (
                  <div className="text-body-secondary small text-truncate">
                    {item.summary}
                  </div>
                )}
                {item.urls.length === 1 ? (
                  <div className="font-monospace small text-body-secondary text-break user-select-all">
                    {item.urls[0]!.url}
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-1 mt-1">
                    {item.urls.map((link) => (
                      <div
                        key={link.url}
                        className="d-flex align-items-center gap-2 min-w-0"
                      >
                        {link.format && (
                          <span className="small text-body-secondary fw-medium flex-shrink-0">
                            {link.format}
                          </span>
                        )}
                        <span className="font-monospace small text-body-secondary text-break user-select-all min-w-0">
                          {link.url}
                        </span>
                        <button
                          type="button"
                          className="btn btn-link btn-sm text-body-secondary text-decoration-none p-1 lh-1 flex-shrink-0"
                          title={link.copyLabel}
                          aria-label={link.copyLabel}
                          onClick={() => void handleCopy(link.url)}
                        >
                          <Icon name="clipboard" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {item.synced === 0 && (
                  <div className="text-warning-emphasis small">
                    {t("pendingSync")}
                  </div>
                )}
              </div>

              <div className="d-flex align-items-center gap-1 flex-shrink-0">
                {item.urls.length === 1 && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-body-secondary text-decoration-none p-1 lh-1"
                    title={item.urls[0]!.copyLabel}
                    aria-label={item.urls[0]!.copyLabel}
                    onClick={() => void handleCopy(item.urls[0]!.url)}
                  >
                    <Icon name="clipboard" />
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-link btn-sm link-danger text-decoration-none p-1 lh-1"
                  title={deleteLabel}
                  aria-label={deleteLabel}
                  onClick={() => setDeleteTarget(item)}
                >
                  <Icon name="trash3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={deleteTarget !== null}
        question={deleteTarget ? confirmDelete(deleteTarget.label) : ""}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await onDelete(deleteTarget.id);
          onToast(deletedToast);
        }}
      />
    </div>
  );
}

interface TrackIntegrationsPageProps {
  trackId: string;
  onToast: (message: string) => void;
}

export function TrackIntegrationsPage({
  trackId,
  onToast,
}: TrackIntegrationsPageProps) {
  const track = useLiveQuery(
    async () => {
      const found = await localDb.tracks.get(trackId);
      return found && found.deleted === 0 ? found : null;
    },
    [trackId]
  );

  const webhooks = useLiveQuery(
    async () => {
      const rows = await localDb.webhooks
        .where("track_id")
        .equals(trackId)
        .filter((w) => w.deleted === 0)
        .toArray();
      rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return rows;
    },
    [trackId],
    [] as WebhookRecord[]
  );

  const shares = useLiveQuery(
    async () => {
      const rows = await localDb.shares
        .where("track_id")
        .equals(trackId)
        .filter((s) => s.deleted === 0)
        .toArray();
      rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return rows;
    },
    [trackId],
    [] as ShareRecord[]
  );

  if (track === undefined) return null;

  if (track === null) {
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

  const encodedId = encodeURIComponent(track.id);
  const origin = window.location.origin;

  const webhookItems: IntegrationLinkItem[] = webhooks.map((wh) => {
    const parts: string[] = [];
    if (wh.default_value !== null && wh.default_value !== undefined) {
      parts.push(`${t("valueLabel")}: ${wh.default_value}`);
    }
    if (wh.default_note) {
      parts.push(`${t("noteLabel")}: ${wh.default_note}`);
    }
    return {
      id: wh.id,
      label: wh.label,
      urls: [{ url: `${origin}/api/hooks/${wh.token}`, copyLabel: t("copyLink") }],
      summary: parts.join(" · ") || undefined,
      synced: wh.synced,
    };
  });

  const shareItems: IntegrationLinkItem[] = shares.map((share) => {
    const rangeLabel = RANGE_LABELS[parseChartRange(share.range, "30d")]();
    const baseUrl = `${origin}/api/public/${share.token}`;
    return {
      id: share.id,
      label: share.label,
      urls: [
        { format: "JSON", url: baseUrl, copyLabel: t("copyJsonLink") },
        { format: "SVG", url: `${baseUrl}.svg`, copyLabel: t("copySvgLink") },
      ],
      summary: share.timezone ? `${rangeLabel} · ${share.timezone}` : rangeLabel,
      synced: share.synced,
    };
  });

  return (
    <section>
      <TrackBreadcrumb track={track} section={t("integrations")} />

      <IntegrationSection
        title={t("webhooks")}
        description={t("webhooksDescription")}
        createHref={`#/tracks/${encodedId}/webhooks/new`}
        createLabel={t("newWebhook")}
        emptyText={t("noWebhooks")}
        deleteLabel={t("deleteWebhook")}
        confirmDelete={(label) => t("confirmDeleteWebhook", label)}
        deletedToast={t("webhookDeletedToast")}
        items={webhookItems}
        onDelete={deleteWebhook}
        onToast={onToast}
      />

      <IntegrationSection
        title={t("shares")}
        description={t("sharesDescription")}
        createHref={`#/tracks/${encodedId}/shares/new`}
        createLabel={t("newShare")}
        emptyText={t("noShares")}
        deleteLabel={t("deleteShare")}
        confirmDelete={(label) => t("confirmDeleteShare", label)}
        deletedToast={t("shareDeletedToast")}
        items={shareItems}
        onDelete={deleteShare}
        onToast={onToast}
      />
    </section>
  );
}
