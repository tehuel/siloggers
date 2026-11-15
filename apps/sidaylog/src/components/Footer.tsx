import React from "react";
import { exportAllData } from "../db.ts";
import { t } from "../i18n/es.ts";
import { Icon } from "./Icon.tsx";

export function Footer() {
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
    <footer className="py-3 mt-auto">
      <div className="container d-flex align-items-center justify-content-between text-body-secondary small">
        <span>{t("appName")}</span>
        <button
          type="button"
          className="btn btn-link btn-sm text-body-secondary text-decoration-none p-0 d-inline-flex align-items-center gap-1"
          onClick={() => void handleExport()}
        >
          <Icon name="download" />
          <span>{t("exportJson")}</span>
        </button>
      </div>
    </footer>
  );
}
