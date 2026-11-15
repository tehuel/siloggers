import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { localDb, type TrackRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { getTrackIcon, type TrackType } from "../types.ts";
import { Icon } from "./Icon.tsx";
import { TrackFormModal } from "./TrackFormModal.tsx";

function getTrackTypeLabel(type: TrackType): string {
  switch (type) {
    case "habit":
      return t("trackTypeHabit");
    case "numeric":
      return t("trackTypeNumeric");
    case "text":
      return t("trackTypeText");
  }
}

function TrackCard({ track }: { track: TrackRecord }) {
  const icon = getTrackIcon(track.type);
  const typeLabel = getTrackTypeLabel(track.type);

  return (
    <div className="col">
      <div className="card h-100 border-0 bg-body rounded-3">
        <div className="card-body p-3 d-flex flex-column justify-content-between">
          <div>
            <div className="d-flex align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2 text-truncate flex-grow-1">
                {track.color && (
                  <span
                    className="rounded-circle flex-shrink-0 d-inline-block"
                    style={{
                      width: "0.625rem",
                      height: "0.625rem",
                      backgroundColor: track.color,
                    }}
                  />
                )}
                <h2 className="h6 card-title mb-0 fw-semibold text-truncate" title={track.name}>
                  {track.name}
                </h2>
              </div>
              <span className="text-body-secondary lh-1 flex-shrink-0" title={typeLabel}>
                <Icon name={icon} className="fs-5" />
              </span>
            </div>

            {track.description && (
              <p className="card-text text-body-secondary small mb-0 mt-1 text-truncate">
                {track.description}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Dashboard() {
  const [createOpen, setCreateOpen] = useState(false);

  const tracks = useLiveQuery(
    () => localDb.tracks.where("deleted").equals(0).sortBy("created_at"),
    [],
    [] as TrackRecord[]
  );

  return (
    <>
      <div className="d-flex align-items-center justify-content-between gap-3 mb-4">
        <h1 className="h4 mb-0 fw-semibold">{t("dashboardHeading")}</h1>
        <button
          type="button"
          className="btn btn-primary btn-sm d-flex align-items-center gap-1"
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
      ) : (
        <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
          {tracks.map((track) => (
            <TrackCard key={track.id} track={track} />
          ))}
        </div>
      )}

      <TrackFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}
