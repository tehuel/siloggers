import React, { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { localDb, type TrackRecord } from "../db.ts";
import { t } from "../i18n/es.ts";
import { Icon } from "./Icon.tsx";
import { TrackCard } from "./TrackCard.tsx";
import { TrackFormModal } from "./TrackFormModal.tsx";

interface DashboardProps {
  onToast: (message: string) => void;
}

export function Dashboard({ onToast }: DashboardProps) {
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
            <TrackCard key={track.id} track={track} onToast={onToast} />
          ))}
        </div>
      )}

      <TrackFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}
