import React from "react";
import { t } from "../i18n/es.ts";

interface AuthGateProps {
  authChecked: boolean;
  onRetry: () => void;
}

export function AuthGate({ authChecked, onRetry }: AuthGateProps) {
  return (
    <main className="container py-5 flex-grow-1 d-flex align-items-center justify-content-center">
      <div
        className="card border-0 bg-body rounded-3 p-4"
        style={{ maxWidth: "24rem", width: "100%" }}
      >
        <div className="d-flex align-items-center gap-2 mb-2">
          <img src="/icon.svg" alt="" width={28} height={28} className="rounded-2" />
          <h1 className="h5 mb-0">{t("appName")}</h1>
        </div>
        {authChecked ? (
          <>
            <h2 className="h6 text-body-secondary mb-2">{t("authRequiredTitle")}</h2>
            <p className="small text-body-secondary mb-3">{t("authRequiredBody")}</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onRetry}
            >
              {t("retryAuth")}
            </button>
          </>
        ) : (
          <p className="small text-body-secondary mb-0">{t("syncing")}</p>
        )}
      </div>
    </main>
  );
}
