import React, { useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Icon } from "@siloggers/core/ui";
import { localDb, reorderTracks, type EntryRecord, type TrackRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { SortableGrid } from "../components/SortableGrid.tsx";
import { TrackCard } from "../components/TrackCard.tsx";

interface DashboardProps {
  onToast: (message: string) => void;
}

const EMPTY_ENTRIES: readonly EntryRecord[] = [];

export function Dashboard({ onToast }: DashboardProps) {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const tracks = useLiveQuery(
    async () => {
      const rows = await localDb.tracks.where("deleted").equals(0).toArray();
      rows.sort(
        (a, b) =>
          (b.sort_order ?? 0) - (a.sort_order ?? 0) ||
          b.created_at.localeCompare(a.created_at)
      );
      return rows;
    },
    [],
    [] as TrackRecord[]
  );

  // Fetch 8 days of entries (extra day buffer for local timezone offsets) in one query.
  const recentEntries = useLiveQuery(
    async () => {
      const cutoff = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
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
      <div className="d-flex align-items-center justify-content-between gap-2 mb-4">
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
        <div className="card border-0 bg-body rounded-3 p-4 text-center">
          <h2 className="h6 mb-1">{t("noTracksTitle")}</h2>
          <p className="small text-body-secondary mb-3">{t("noTracksBody")}</p>
          <div>
            <a
              href="#/tracks/new"
              className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
            >
              <Icon name="plus-lg" />
              <span>{t("newTrack")}</span>
            </a>
          </div>
        </div>
      ) : filteredTracks.length === 0 ? (
        <div className="card border-0 bg-body rounded-3 p-4 text-center">
          <h2 className="h6 mb-1">{t("noSearchMatchesTitle")}</h2>
          <p className="small text-body-secondary mb-3">
            {t("noSearchMatchesBody", trimmedQuery)}
          </p>
          <div>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={handleClearSearch}
            >
              {t("clearSearch")}
            </button>
          </div>
        </div>
      ) : (
        <SortableGrid
          items={filteredTracks}
          disabled={!canReorder}
          onReorder={(orderedIds) => void reorderTracks(orderedIds)}
          renderItem={(track, { handleProps, isDragging, isOverlay }) => (
            <TrackCard
              track={track}
              entries={entriesByTrack.get(track.id) ?? EMPTY_ENTRIES}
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
