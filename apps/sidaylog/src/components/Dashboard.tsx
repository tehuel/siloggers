import React, { useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { exportAllData, localDb, type TrackRecord } from "../db.ts";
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
  const searchRef = useRef<HTMLInputElement>(null);

  const tracks = useLiveQuery(
    () => localDb.tracks.where("deleted").equals(0).sortBy("created_at"),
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

  const handleExport = async () => {
    const data = await exportAllData();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sidaylog-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <h1 className="h4 mb-0 fw-semibold">{t("dashboardHeading")}</h1>

        <div className="d-flex align-items-center gap-2 ms-auto">
          {tracks.length > 0 && (
            <div className="input-group input-group-sm" style={{ maxWidth: "15rem" }}>
              <input
                ref={searchRef}
                type="search"
                className="form-control"
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchPlaceholder")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query ? (
                <button
                  type="button"
                  className="btn btn-outline-secondary d-flex align-items-center"
                  aria-label={t("clearSearch")}
                  title={t("clearSearch")}
                  onClick={handleClearSearch}
                >
                  <Icon name="x-lg" />
                </button>
              ) : (
                <span className="input-group-text text-body-secondary">
                  <Icon name="search" />
                </span>
              )}
            </div>
          )}

          {tracks.length > 0 && (
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 flex-shrink-0"
              title={t("exportJson")}
              aria-label={t("exportJson")}
              onClick={() => void handleExport()}
            >
              <Icon name="download" />
              <span className="d-none d-sm-inline">{t("exportJson")}</span>
            </button>
          )}

          <button
            type="button"
            className="btn btn-primary btn-sm d-flex align-items-center gap-1 flex-shrink-0"
            onClick={() => setCreateOpen(true)}
          >
            <Icon name="plus-lg" />
            <span>{t("newTrack")}</span>
          </button>
        </div>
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
          {filteredTracks.map((track) => (
            <TrackCard key={track.id} track={track} onToast={onToast} />
          ))}
        </div>
      )}

      <TrackFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}
