import { useMemo, useRef, useState } from "react";
import { subDays } from "date-fns";
import { useLiveQuery } from "dexie-react-hooks";
import { EmptyState, Icon } from "@siloggers/core/ui";
import {
  localDb,
  reorderTracks,
  sortTracksLocally,
  type EntryRecord,
  type TrackRecord,
} from "../db.ts";
import { t } from "../i18n/index.ts";
import { SortableGrid } from "../components/SortableGrid.tsx";
import { TrackCard } from "../components/TrackCard.tsx";

interface DashboardProps {
  initialSyncDone?: boolean;
  onToast: (message: string) => void;
}

const EMPTY_ENTRIES: readonly EntryRecord[] = [];

export function Dashboard({
  initialSyncDone = true,
  onToast,
}: DashboardProps) {
  const [query, setQuery] = useState("");
  const [orderVersion, setOrderVersion] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);

  const rawTracks = useLiveQuery(
    async () => localDb.tracks.where("deleted").equals(0).toArray(),
    []
  );

  const tracks = useMemo(
    () => sortTracksLocally(rawTracks ?? []),
    [rawTracks, orderVersion]
  );

  const showNoTracks =
    rawTracks !== undefined && rawTracks.length === 0 && initialSyncDone;

  const sharedTrackIds = useLiveQuery(
    async () => {
      const members = await localDb.track_members
        .where("deleted")
        .equals(0)
        .toArray();
      return new Set(members.map((m) => m.track_id));
    },
    [],
    new Set<string>()
  );

  // Fetch 8 days of entries (extra day buffer for local timezone offsets) in one query.
  const recentEntries = useLiveQuery(
    async () => {
      const cutoff = subDays(new Date(), 8).toISOString();
      return localDb.entries
        .where("timestamp")
        .aboveOrEqual(cutoff)
        .filter((e) => e.deleted === 0)
        .toArray();
    },
    [],
    [] as EntryRecord[]
  );

  const entriesByTrack = useMemo(() => {
    const map = new Map<string, EntryRecord[]>();
    for (const entry of recentEntries) {
      const list = map.get(entry.track_id);
      if (list) {
        list.push(entry);
      } else {
        map.set(entry.track_id, [entry]);
      }
    }
    return map;
  }, [recentEntries]);

  const trimmedQuery = query.trim();
  const filteredTracks = useMemo(() => {
    if (!trimmedQuery) return tracks;
    const q = trimmedQuery.toLowerCase();
    return tracks.filter(
      (track) =>
        track.name.toLowerCase().includes(q) ||
        (track.description?.toLowerCase().includes(q) ?? false)
    );
  }, [tracks, trimmedQuery]);

  const handleClearSearch = () => {
    setQuery("");
    searchRef.current?.focus();
  };

  const canReorder = !trimmedQuery && tracks.length > 1;

  return (
    <>
      <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
        {tracks.length > 0 && (
          <div
            className="input-group input-group-sm bg-body rounded-3 overflow-hidden"
            style={{ maxWidth: "15rem" }}
          >
            <input
              ref={searchRef}
              type="search"
              className="form-control border-0 bg-body shadow-none"
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query ? (
              <button
                type="button"
                className="btn border-0 bg-body text-body-secondary d-flex align-items-center"
                aria-label={t("clearSearch")}
                title={t("clearSearch")}
                onClick={handleClearSearch}
              >
                <Icon name="x-lg" />
              </button>
            ) : (
              <span className="input-group-text border-0 bg-body text-body-secondary">
                <Icon name="search" />
              </span>
            )}
          </div>
        )}

        <a
          href="#/tracks/new"
          className="btn btn-primary btn-sm d-flex align-items-center gap-1 flex-shrink-0 ms-auto"
        >
          <Icon name="plus-lg" />
          <span>{t("newTrack")}</span>
        </a>
      </div>

      {tracks.length === 0 ? (
        showNoTracks ? (
          <EmptyState
            title={t("noTracksTitle")}
            description={t("noTracksBody")}
            action={
              <a
                href="#/tracks/new"
                className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
              >
                <Icon name="plus-lg" />
                <span>{t("newTrack")}</span>
              </a>
            }
          />
        ) : null
      ) : filteredTracks.length === 0 ? (
        <EmptyState
          title={t("noSearchMatchesTitle")}
          description={t("noSearchMatchesBody", trimmedQuery)}
          action={
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={handleClearSearch}
            >
              {t("clearSearch")}
            </button>
          }
        />
      ) : (
        <SortableGrid
          items={filteredTracks}
          disabled={!canReorder}
          onReorder={(orderedIds) => {
            reorderTracks(orderedIds);
            setOrderVersion((v) => v + 1);
          }}
          renderItem={(track, { handleProps, isDragging, isOverlay }) => (
            <TrackCard
              track={track}
              entries={entriesByTrack.get(track.id) ?? EMPTY_ENTRIES}
              isShared={sharedTrackIds.has(track.id)}
              onToast={onToast}
              handleProps={handleProps}
              isDragging={isDragging}
              isOverlay={isOverlay}
            />
          )}
        />
      )}
    </>
  );
}
