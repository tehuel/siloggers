import React, { useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { localDb, reorderTracks, type TrackRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { Icon } from "./Icon.tsx";
import { TrackCard } from "./TrackCard.tsx";
import { TrackFormModal } from "./TrackFormModal.tsx";

interface DashboardProps {
  onToast: (message: string) => void;
}

export function Dashboard({ onToast }: DashboardProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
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

  const moveTrack = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex === toIndex ||
      fromIndex >= tracks.length ||
      toIndex >= tracks.length
    ) {
      return;
    }
    const next = [...tracks];
    const [moved] = next.splice(fromIndex, 1);
    if (!moved) return;
    next.splice(toIndex, 0, moved);
    void reorderTracks(next.map((track) => track.id));
  };

  const handleDropOn = (targetId: string) => {
    if (draggedId && draggedId !== targetId) {
      const fromIndex = tracks.findIndex((t) => t.id === draggedId);
      const toIndex = tracks.findIndex((t) => t.id === targetId);
      moveTrack(fromIndex, toIndex);
    }
    setDraggedId(null);
    setDragOverId(null);
  };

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

        <button
          type="button"
          className="btn btn-primary btn-sm d-flex align-items-center gap-1 flex-shrink-0 ms-auto"
          onClick={() => setCreateOpen(true)}
        >
          <Icon name="plus-lg" />
          <span>{t("newTrack")}</span>
        </button>
      </div>

      {tracks.length === 0 ? (
        <div className="card border-0 bg-body rounded-3 p-4 text-center">
          <h2 className="h6 mb-1">{t("noTracksTitle")}</h2>
          <p className="small text-body-secondary mb-3">{t("noTracksBody")}</p>
          <div>
            <button
              type="button"
              className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
              onClick={() => setCreateOpen(true)}
            >
              <Icon name="plus-lg" />
              <span>{t("newTrack")}</span>
            </button>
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
        <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
          {filteredTracks.map((track, index) => (
            <TrackCard
              key={track.id}
              track={track}
              onToast={onToast}
              canReorder={canReorder}
              isDragging={draggedId === track.id}
              isDragOver={dragOverId === track.id && draggedId !== track.id}
              canMoveUp={index > 0}
              canMoveDown={index < filteredTracks.length - 1}
              onDragStart={() => setDraggedId(track.id)}
              onDragOver={() => {
                if (dragOverId !== track.id) setDragOverId(track.id);
              }}
              onDrop={() => handleDropOn(track.id)}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              onMoveUp={() => moveTrack(index, index - 1)}
              onMoveDown={() => moveTrack(index, index + 1)}
            />
          ))}
        </div>
      )}

      <TrackFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}
