import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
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
  const [activeId, setActiveId] = useState<string | null>(null);
  const [optimisticIds, setOptimisticIds] = useState<string[] | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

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

  useEffect(() => {
    setOptimisticIds(null);
  }, [tracks]);

  const orderedTracks = useMemo(() => {
    if (!optimisticIds) return tracks;
    const byId = new Map(tracks.map((track) => [track.id, track]));
    const ordered: TrackRecord[] = [];
    for (const id of optimisticIds) {
      const track = byId.get(id);
      if (track) {
        ordered.push(track);
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) {
      ordered.push(remaining);
    }
    return ordered;
  }, [tracks, optimisticIds]);

  const trimmedQuery = query.trim();
  const filteredTracks = useMemo(() => {
    if (!trimmedQuery) return orderedTracks;
    const q = trimmedQuery.toLowerCase();
    return orderedTracks.filter(
      (track) =>
        track.name.toLowerCase().includes(q) ||
        (track.description?.toLowerCase().includes(q) ?? false)
    );
  }, [orderedTracks, trimmedQuery]);

  const handleClearSearch = () => {
    setQuery("");
    searchRef.current?.focus();
  };

  const canReorder = !trimmedQuery && orderedTracks.length > 1;
  const activeTrack = activeId
    ? orderedTracks.find((track) => track.id === activeId) ?? null
    : null;

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (!over || active.id === over.id) return;
    const oldIndex = orderedTracks.findIndex((track) => track.id === active.id);
    const newIndex = orderedTracks.findIndex((track) => track.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const nextIds = arrayMove(orderedTracks, oldIndex, newIndex).map(
      (track) => track.id
    );
    setOptimisticIds(nextIds);
    void reorderTracks(nextIds);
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
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={({ active }) => setActiveId(String(active.id))}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <SortableContext
            items={filteredTracks.map((track) => track.id)}
            strategy={rectSortingStrategy}
          >
            <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
              {filteredTracks.map((track) => (
                <TrackCard
                  key={track.id}
                  track={track}
                  onToast={onToast}
                  canReorder={canReorder}
                />
              ))}
            </div>
          </SortableContext>
          <DragOverlay dropAnimation={null}>
            {activeTrack ? (
              <TrackCard
                track={activeTrack}
                onToast={onToast}
                canReorder
                isOverlay
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <TrackFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}
