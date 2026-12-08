import React from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  EmptyState,
  IntegrationSection,
  MembersSection,
  ResourceBreadcrumb,
  type IntegrationLinkItem,
} from "@siloggers/core/ui";
import {
  addTrackMember,
  deleteShare,
  deleteWebhook,
  localDb,
  removeTrackMember,
  type ShareRecord,
  type TrackMemberRecord,
  type WebhookRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import { parseChartRange, type ChartRange } from "../types.ts";

const RANGE_LABELS: Record<ChartRange, () => string> = {
  "7d": () => t("chartRange7d"),
  "30d": () => t("chartRange30d"),
  "12m": () => t("chartRange12m"),
};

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

  const members = useLiveQuery(
    async () => {
      const rows = await localDb.track_members
        .where("track_id")
        .equals(trackId)
        .filter((m) => m.deleted === 0)
        .toArray();
      rows.sort((a, b) => a.member_id.localeCompare(b.member_id));
      return rows;
    },
    [trackId],
    [] as TrackMemberRecord[]
  );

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
      urls: [
        {
          format: t("urlLabel"),
          url: `${origin}/api/hooks/${wh.token}`,
          copyLabel: t("copyLink"),
        },
      ],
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
      <ResourceBreadcrumb
        name={track.name}
        href={`#/tracks/${encodedId}`}
        color={track.color}
        section={t("integrations")}
      />

      <MembersSection
        description={t("trackMembersDescription")}
        owner={track.user_id}
        members={members}
        onAdd={(username) => addTrackMember(track.id, username).then(() => undefined)}
        onRemove={(username) => removeTrackMember(track.id, username)}
        onToast={onToast}
      />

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
