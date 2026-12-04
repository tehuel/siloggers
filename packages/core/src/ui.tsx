import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { version } from "../../../package.json";
import { useClickOutside, useEscapeKey } from "./hooks.ts";
import { commonT } from "./i18n.ts";

export type IconName =
  | "activity"
  | "hash"
  | "check2-circle"
  | "justify-left"
  | "slash-circle"
  | "plus-lg"
  | "search"
  | "x-lg"
  | "pencil"
  | "trash3"
  | "circle-half"
  | "download"
  | "upload"
  | "person-circle"
  | "box-arrow-right"
  | "grip-vertical"
  | "clipboard"
  | "chevron-right"
  | "grid-3x3-gap"
  | "bar-chart"
  | "graph-up"
  | "three-dots-vertical"
  | "cloud-check"
  | "cloud-arrow-up"
  | "cloud-slash";

const ICON_PATHS: Record<IconName, React.ReactNode> = {
  activity: (
    <path
      fillRule="evenodd"
      d="M6 2a.5.5 0 0 1 .47.33L10 12.036l1.528-3.824A.5.5 0 0 1 12 8h3.5a.5.5 0 0 1 0 1h-3.15l-1.88 4.7a.5.5 0 0 1-.94 0L6 3.964 4.472 7.824A.5.5 0 0 1 4 8H.5a.5.5 0 0 1 0-1H3.65l1.88-4.7A.5.5 0 0 1 6 2"
    />
  ),
  hash: (
    <path d="M8.39 12.648a1 1 0 0 0-.015.18c0 .305.21.508.5.508.266 0 .492-.172.555-.477l.554-2.703h1.204c.421 0 .617-.234.617-.547 0-.312-.188-.53-.617-.53h-.985l.516-2.524h1.265c.43 0 .618-.227.618-.547 0-.313-.188-.524-.618-.524h-1.046l.476-2.304a1 1 0 0 0 .016-.164.51.51 0 0 0-.516-.516.54.54 0 0 0-.539.43l-.523 2.554H7.617l.477-2.304c.008-.04.015-.118.015-.164a.51.51 0 0 0-.523-.516.54.54 0 0 0-.531.43L6.53 5.484H5.414c-.43 0-.617.22-.617.532s.187.539.617.539h.906l-.515 2.523H4.609c-.421 0-.609.219-.609.531s.188.547.61.547h.976l-.516 2.492c-.008.04-.015.125-.015.18 0 .305.21.508.5.508.265 0 .492-.172.554-.477l.555-2.703h2.242zm-1-6.109h2.266l-.515 2.563H6.859l.532-2.563z" />
  ),
  "check2-circle": (
    <>
      <path d="M2.5 8a5.5 5.5 0 0 1 8.25-4.764.5.5 0 0 0 .5-.866A6.5 6.5 0 1 0 14.5 8a.5.5 0 0 0-1 0 5.5 5.5 0 1 1-11 0" />
      <path d="M15.354 3.354a.5.5 0 0 0-.708-.708L8 9.293 5.354 6.646a.5.5 0 1 0-.708.708l3 3a.5.5 0 0 0 .708 0z" />
    </>
  ),
  "justify-left": (
    <path
      fillRule="evenodd"
      d="M2 12.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5"
    />
  ),
  "slash-circle": (
    <>
      <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16" />
      <path d="M11.354 4.646a.5.5 0 0 0-.708 0l-6 6a.5.5 0 0 0 .708.708l6-6a.5.5 0 0 0 0-.708" />
    </>
  ),
  "plus-lg": (
    <path
      fillRule="evenodd"
      d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"
    />
  ),
  search: (
    <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0" />
  ),
  "x-lg": (
    <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
  ),
  pencil: (
    <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207zm1.586 3-2.293-2.293L3.5 10.707 2.707 13.293 5.293 12.5z" />
  ),
  trash3: (
    <path d="M6.5 1h3a.5.5 0 0 1 .5.5v1H6v-1a.5.5 0 0 1 .5-.5M11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3A1.5 1.5 0 0 0 5 1.5v1H1.5a.5.5 0 0 0 0 1h.538l.853 10.66A2 2 0 0 0 4.885 16h6.23a2 2 0 0 0 1.994-1.84l.853-10.66h.538a.5.5 0 0 0 0-1zm1.958 1-.846 10.58a1 1 0 0 1-.997.92h-6.23a1 1 0 0 1-.997-.92L3.042 3.5zm-7.487 1a.5.5 0 0 1 .528.47l.5 8.5a.5.5 0 0 1-.998.06L5 5.03a.5.5 0 0 1 .47-.53Zm5.058 0a.5.5 0 0 1 .47.53l-.5 8.5a.5.5 0 1 1-.998-.06l.5-8.5a.5.5 0 0 1 .528-.47M8 4.5a.5.5 0 0 1 .5.5v8.5a.5.5 0 0 1-1 0V5a.5.5 0 0 1 .5-.5" />
  ),
  "circle-half": (
    <path d="M8 15A7 7 0 1 0 8 1zm0 1A8 8 0 1 1 8 0a8 8 0 0 1 0 16" />
  ),
  download: (
    <>
      <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5" />
      <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708z" />
    </>
  ),
  upload: (
    <>
      <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5" />
      <path d="M7.646 1.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1-.708.708L8.5 2.707V11.5a.5.5 0 0 1-1 0V2.707L5.354 4.854a.5.5 0 1 1-.708-.708z" />
    </>
  ),
  "person-circle": (
    <>
      <path d="M11 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0" />
      <path
        fillRule="evenodd"
        d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8m8-7a7 7 0 0 0-5.468 11.37C3.242 11.226 4.805 10 8 10s4.757 1.225 5.468 2.37A7 7 0 0 0 8 1"
      />
    </>
  ),
  "box-arrow-right": (
    <>
      <path
        fillRule="evenodd"
        d="M10 12.5a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v2a.5.5 0 0 0 1 0v-2A1.5 1.5 0 0 0 9.5 2h-8A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-2a.5.5 0 0 0-1 0z"
      />
      <path
        fillRule="evenodd"
        d="M15.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708.708L14.293 7.5H5.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708z"
      />
    </>
  ),
  "grip-vertical": (
    <path d="M7 2a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0M7 5a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0M7 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0m-3 3a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0m-3 3a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0" />
  ),
  clipboard: (
    <>
      <path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1z" />
      <path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0z" />
    </>
  ),
  "chevron-right": (
    <path
      fillRule="evenodd"
      d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708"
    />
  ),
  "grid-3x3-gap": (
    <path d="M4 2v2H2V2zm1 12v-2a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1m0-5V7a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1m0-5V2a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1m5 10v-2a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1m0-5V7a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1m0-5V2a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1M9 2v2H7V2zm5 0v2h-2V2zM4 7v2H2V7zm5 0v2H7V7zm5 0h-2v2h2zM4 12v2H2v-2zm5 0v2H7v-2zm5 0v2h-2v-2zM12 1a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1zm-1 6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1zm1 4a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1z" />
  ),
  "bar-chart": (
    <path d="M4 11H2v3h2zm5-4H7v7h2zm5-5v12h-2V2zm-2-1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1zM6 7a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zm-5 4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1z" />
  ),
  "graph-up": (
    <path
      fillRule="evenodd"
      d="M0 0h1v15h15v1H0zm14.817 3.113a.5.5 0 0 1 .07.704l-4.5 5.5a.5.5 0 0 1-.74.037L7.06 6.767l-3.656 5.027a.5.5 0 0 1-.808-.588l4-5.5a.5.5 0 0 1 .758-.06l2.609 2.61 4.15-5.073a.5.5 0 0 1 .704-.07"
    />
  ),
  "three-dots-vertical": (
    <path d="M9.5 13a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0" />
  ),
  "cloud-check": (
    <>
      <path
        fillRule="evenodd"
        d="M10.354 6.146a.5.5 0 0 1 0 .708l-3 3a.5.5 0 0 1-.708 0l-1.5-1.5a.5.5 0 1 1 .708-.708L7 8.793l2.646-2.647a.5.5 0 0 1 .708 0"
      />
      <path d="M4.406 3.342A5.53 5.53 0 0 1 8 2c2.69 0 4.923 2 5.166 4.579C14.758 6.804 16 8.137 16 9.773 16 11.569 14.502 13 12.687 13H3.781C1.708 13 0 11.366 0 9.318c0-1.763 1.266-3.223 2.942-3.593.143-.863.698-1.723 1.464-2.383m.653.757c-.757.653-1.153 1.44-1.153 2.056v.448l-.445.049C2.064 6.805 1 7.952 1 9.318 1 10.785 2.23 12 3.781 12h8.906C13.98 12 15 10.988 15 9.773c0-1.216-1.02-2.228-2.313-2.228h-.5v-.5C12.188 4.825 10.328 3 8 3a4.53 4.53 0 0 0-2.941 1.1z" />
    </>
  ),
  "cloud-arrow-up": (
    <>
      <path
        fillRule="evenodd"
        d="M7.646 5.146a.5.5 0 0 1 .708 0l2 2a.5.5 0 0 1-.708.708L8.5 6.707V10.5a.5.5 0 0 1-1 0V6.707L6.354 7.854a.5.5 0 1 1-.708-.708z"
      />
      <path d="M4.406 3.342A5.53 5.53 0 0 1 8 2c2.69 0 4.923 2 5.166 4.579C14.758 6.804 16 8.137 16 9.773 16 11.569 14.502 13 12.687 13H3.781C1.708 13 0 11.366 0 9.318c0-1.763 1.266-3.223 2.942-3.593.143-.863.698-1.723 1.464-2.383m.653.757c-.757.653-1.153 1.44-1.153 2.056v.448l-.445.049C2.064 6.805 1 7.952 1 9.318 1 10.785 2.23 12 3.781 12h8.906C13.98 12 15 10.988 15 9.773c0-1.216-1.02-2.228-2.313-2.228h-.5v-.5C12.188 4.825 10.328 3 8 3a4.53 4.53 0 0 0-2.941 1.1z" />
    </>
  ),
  "cloud-slash": (
    <>
      <path
        fillRule="evenodd"
        d="M3.112 5.112a3 3 0 0 0-.17.613C1.266 6.095 0 7.555 0 9.318 0 11.366 1.708 13 3.781 13H11l-1-1H3.781C2.231 12 1 10.785 1 9.318c0-1.365 1.064-2.513 2.46-2.666l.446-.05v-.447c0-.075.006-.152.018-.231zm2.55-1.45-.725-.725A5.5 5.5 0 0 1 8 2c2.69 0 4.923 2 5.166 4.579C14.758 6.804 16 8.137 16 9.773a3.2 3.2 0 0 1-1.516 2.711l-.733-.733C14.498 11.378 15 10.626 15 9.773c0-1.216-1.02-2.228-2.313-2.228h-.5v-.5C12.188 4.825 10.328 3 8 3c-.875 0-1.678.26-2.339.661z"
      />
      <path d="m13.646 14.354-12-12 .708-.708 12 12z" />
    </>
  ),
};

export function Icon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const iconName = name as IconName;
  const content = ICON_PATHS[iconName] ?? ICON_PATHS.activity;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      fill="currentColor"
      className={`bi bi-${iconName} ${className ?? ""}`.trim()}
      viewBox="0 0 16 16"
      aria-hidden={true}
      style={{ verticalAlign: "-0.125em" }}
    >
      {content}
    </svg>
  );
}

export interface AuthGateProps {
  appName: string;
  authChecked: boolean;
  onRetry: () => void;
}

export function AuthGate({ appName, authChecked, onRetry }: AuthGateProps) {
  return (
    <main className="container py-5 flex-grow-1 d-flex align-items-center justify-content-center">
      <div
        className="card border-0 bg-body rounded-3 p-4"
        style={{ maxWidth: "24rem", width: "100%" }}
      >
        <div className="d-flex align-items-center gap-2 mb-2">
          <img src="/icon.svg" alt="" width={28} height={28} className="rounded-2" />
          <h1 className="h5 mb-0">{appName}</h1>
        </div>
        {authChecked ? (
          <>
            <h2 className="h6 text-body-secondary mb-2">{commonT("authRequiredTitle")}</h2>
            <p className="small text-body-secondary mb-3">{commonT("authRequiredBody")}</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onRetry}
            >
              {commonT("retryAuth")}
            </button>
          </>
        ) : (
          <p className="small text-body-secondary mb-0">{commonT("syncing")}</p>
        )}
      </div>
    </main>
  );
}

export interface NavbarProps {
  appName: string;
  brandHref?: string;
  user: string;
  isOnline: boolean;
  isSyncing: boolean;
  unsyncedCount: number;
  theme: "dark" | "light";
  onTriggerSync: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
  children?: React.ReactNode;
}

export function Navbar({
  appName,
  brandHref = "#/",
  user,
  isOnline,
  isSyncing,
  unsyncedCount,
  theme,
  onTriggerSync,
  onToggleTheme,
  onLogout,
  children,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useClickOutside(menuRef, menuOpen, () => setMenuOpen(false));
  useEscapeKey(menuOpen, () => setMenuOpen(false));

  const syncLabel = isSyncing
    ? commonT("syncing")
    : !isOnline
      ? commonT("offline", unsyncedCount)
      : unsyncedCount > 0
        ? commonT("unsynced", unsyncedCount)
        : commonT("synced");

  return (
    <nav className="navbar navbar-expand bg-body border-0 app-navbar">
      <div className="container">
        <a
          href={brandHref}
          className="navbar-brand fw-semibold d-flex align-items-center gap-2 text-decoration-none"
        >
          <img src="/icon.svg" alt="" width={24} height={24} className="rounded-2" />
          {appName}
        </a>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-sm btn-link text-decoration-none text-body-secondary d-inline-flex align-items-center gap-1 text-nowrap px-2"
            title={`${syncLabel} · ${commonT("syncNow")}`}
            aria-label={syncLabel}
            onClick={onTriggerSync}
          >
            {isSyncing ? (
              <span
                className="spinner-border spinner-border-sm"
                role="status"
                aria-hidden="true"
              />
            ) : !isOnline ? (
              <Icon name="cloud-slash" />
            ) : unsyncedCount > 0 ? (
              <Icon name="cloud-arrow-up" />
            ) : (
              <Icon name="cloud-check" />
            )}
            {!isSyncing && unsyncedCount > 0 && (
              <span className="d-sm-none">{unsyncedCount}</span>
            )}
            <span className="d-none d-sm-inline">{syncLabel}</span>
          </button>

          {children}

          <div className="dropdown" ref={menuRef}>
            <button
              type="button"
              className="btn btn-sm btn-link text-decoration-none text-body-secondary dropdown-toggle d-flex align-items-center gap-2 px-2"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <Icon name="person-circle" />
              <span>{user}</span>
            </button>

            {menuOpen && (
              <ul
                className="dropdown-menu dropdown-menu-end show shadow-sm border mt-2"
                data-bs-popper="static"
              >
                <li>
                  <button
                    type="button"
                    className="dropdown-item text-body-secondary d-flex align-items-center gap-2"
                    onClick={() => {
                      onToggleTheme();
                      setMenuOpen(false);
                    }}
                  >
                    <Icon name="circle-half" />
                    <span>
                      {theme === "dark" ? commonT("switchToLight") : commonT("switchToDark")}
                    </span>
                  </button>
                </li>
                <li>
                  <hr className="dropdown-divider" />
                </li>
                <li>
                  <button
                    type="button"
                    className="dropdown-item text-body-secondary d-flex align-items-center gap-2"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                  >
                    <Icon name="box-arrow-right" />
                    <span>{commonT("logout")}</span>
                  </button>
                </li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  size?: "sm";
  titleClassName?: string;
  disableClose?: boolean;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  size,
  titleClassName = "modal-title",
  disableClose = false,
  children,
}: ModalProps) {
  const titleId = useId();
  useEscapeKey(open && !disableClose, onClose);

  if (!open) return null;

  const dialogSizeClass = size ? `modal-${size}` : "";

  return (
    <>
      <div
        className="modal-backdrop fade show"
        onClick={() => {
          if (!disableClose) onClose();
        }}
      />
      <div
        className="modal fade show d-block"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => {
          if (e.target === e.currentTarget && !disableClose) onClose();
        }}
      >
        <div className={`modal-dialog modal-dialog-centered ${dialogSizeClass}`.trim()}>
          <div className="modal-content border-0">
            <div className="modal-header border-0 pb-0">
              <h5 className={titleClassName} id={titleId}>
                {title}
              </h5>
              <button
                type="button"
                className="btn-close"
                aria-label={commonT("close")}
                disabled={disableClose}
                onClick={onClose}
              />
            </div>
            {children}
          </div>
        </div>
      </div>
    </>
  );
}

export interface ModalSubmitButtonProps {
  label: string;
  submitting: boolean;
  disabled?: boolean;
  variant?: "primary" | "danger";
  size?: "sm";
  type?: "submit" | "button";
  buttonRef?: React.Ref<HTMLButtonElement>;
  onClick?: () => void;
}

export function ModalSubmitButton({
  label,
  submitting,
  disabled = false,
  variant = "primary",
  size,
  type = "submit",
  buttonRef,
  onClick,
}: ModalSubmitButtonProps) {
  const sizeClass = size ? `btn-${size}` : "";
  return (
    <button
      ref={buttonRef}
      type={type}
      className={`btn btn-${variant} ${sizeClass} d-flex align-items-center gap-2`.trim()}
      disabled={submitting || disabled}
      onClick={onClick}
    >
      {submitting && (
        <span
          className="spinner-border spinner-border-sm"
          role="status"
          aria-hidden="true"
        />
      )}
      <span>{label}</span>
    </button>
  );
}

export interface ConfirmModalProps {
  open: boolean;
  question: string;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

export function ConfirmModal({
  open,
  question,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => confirmBtnRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={commonT("confirmTitle")}
      titleClassName="modal-title h6"
      size="sm"
      disableClose={submitting}
    >
      <div className="modal-body py-3">
        <p className="mb-0">{question}</p>
      </div>

      <div className="modal-footer border-0 pt-0">
        <button
          type="button"
          className="btn btn-link text-secondary text-decoration-none btn-sm"
          disabled={submitting}
          onClick={onClose}
        >
          {commonT("cancel")}
        </button>
        <ModalSubmitButton
          label={commonT("deleteAction")}
          submitting={submitting}
          variant="danger"
          size="sm"
          type="button"
          buttonRef={confirmBtnRef}
          onClick={() => void handleConfirm()}
        />
      </div>
    </Modal>
  );
}

export function useToast(durationMs = 3000) {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setMessage(null);
  }, []);

  const showToast = useCallback(
    (nextMessage: string) => {
      setMessage(nextMessage);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setMessage(null);
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { message, showToast, dismissToast };
}

export interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function Toast({ message, onDismiss }: ToastProps) {
  if (!message) return null;

  return (
    <div
      className="toast-container position-fixed bottom-0 end-0 p-3"
      style={{ zIndex: 1080 }}
    >
      <div className="toast show align-items-center text-bg-success border-0" role="status">
        <div className="d-flex">
          <div className="toast-body">{message}</div>
          <button
            type="button"
            className="btn-close btn-close-white me-2 m-auto"
            aria-label={commonT("close")}
            onClick={onDismiss}
          />
        </div>
      </div>
    </div>
  );
}

export interface PageHeaderProps {
  title: string;
  actionHref?: string;
  actionLabel?: string;
}

export function PageHeader({
  title,
  actionHref,
  actionLabel,
}: PageHeaderProps) {
  return (
    <div className="d-flex justify-content-between align-items-center mb-3">
      <h2 className="h6 mb-0 fw-medium text-body-secondary">{title}</h2>
      {actionHref && actionLabel && (
        <a href={actionHref} className="btn btn-sm btn-primary">
          {actionLabel}
        </a>
      )}
    </div>
  );
}

export interface CollapsibleProps {
  label: React.ReactNode;
  action?: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Collapsible({
  label,
  action,
  defaultOpen = false,
  className,
  children,
}: CollapsibleProps) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <div className={className}>
      <div className="d-flex justify-content-between align-items-center gap-2">
        <button
          type="button"
          className="btn btn-link btn-sm text-body-secondary text-decoration-none p-0 d-inline-flex align-items-center gap-1 fw-medium"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span
            className="d-inline-flex"
            style={{
              transform: open ? "rotate(90deg)" : "rotate(0deg)",
              transition: "transform 0.15s ease",
            }}
          >
            <Icon name="chevron-right" />
          </span>
          {label}
        </button>

        {action && (
          <div
            aria-hidden={!open}
            style={{
              opacity: open ? 1 : 0,
              visibility: open ? "visible" : "hidden",
              pointerEvents: open ? "auto" : "none",
              transition: "opacity 0.15s ease",
            }}
          >
            {action}
          </div>
        )}
      </div>

      <div
        id={contentId}
        style={{
          display: "grid",
          gridTemplateRows: open ? "1fr" : "0fr",
          transition: "grid-template-rows 0.2s ease",
        }}
      >
        <div style={{ overflow: "hidden" }} aria-hidden={!open}>
          {children}
        </div>
      </div>
    </div>
  );
}

export interface WebhookListItem {
  id: string;
  label: string;
  token: string;
  summary?: string;
  synced?: number;
}

export interface WebhooksSectionProps {
  items: readonly WebhookListItem[];
  createHref: string;
  onDelete: (id: string) => Promise<void>;
  onToast: (message: string) => void;
  deletedToast: string;
}

export function WebhooksSection({
  items,
  createHref,
  onDelete,
  onToast,
  deletedToast,
}: WebhooksSectionProps) {
  const [deleteTarget, setDeleteTarget] = useState<WebhookListItem | null>(
    null
  );

  const buildUrl = (token: string) =>
    `${window.location.origin}/api/hooks/${token}`;

  const handleCopy = async (token: string) => {
    const url = buildUrl(token);
    if (!navigator.clipboard?.writeText) return;
    await navigator.clipboard.writeText(url);
    onToast(commonT("linkCopied"));
  };

  return (
    <>
      <Collapsible
        className="mt-4"
        label={
          items.length > 0
            ? `${commonT("webhooks")} (${items.length})`
            : commonT("webhooks")
        }
        action={
          <a
            href={createHref}
            className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
          >
            <Icon name="plus-lg" />
            <span>{commonT("newWebhook")}</span>
          </a>
        }
      >
      <div className="mt-3">
        {items.length === 0 ? (
          <div className="card text-center text-body-secondary py-4 border-0 rounded-3 bg-body">
            <p className="small mb-0">{commonT("noWebhooks")}</p>
          </div>
        ) : (
          <div className="list-group list-group-flush rounded-3 overflow-hidden">
            {items.map((wh) => {
              const url = buildUrl(wh.token);
              return (
                <div
                  key={wh.id}
                  className="list-group-item border-0 p-3 d-flex justify-content-between align-items-center gap-3"
                >
                  <div className="min-w-0">
                    <div className="fw-medium text-truncate">{wh.label}</div>
                    {wh.summary && (
                      <div className="text-body-secondary small text-truncate">
                        {wh.summary}
                      </div>
                    )}
                    <div className="font-monospace small text-body-secondary text-break user-select-all">
                      {url}
                    </div>
                    {wh.synced === 0 && (
                      <div className="text-warning-emphasis small">
                        {commonT("pendingSync")}
                      </div>
                    )}
                  </div>

                  <div className="d-flex align-items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      className="btn btn-link btn-sm text-body-secondary text-decoration-none p-1 lh-1"
                      title={commonT("copyLink")}
                      aria-label={commonT("copyLink")}
                      onClick={() => void handleCopy(wh.token)}
                    >
                      <Icon name="clipboard" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-link btn-sm link-danger text-decoration-none p-1 lh-1"
                      title={commonT("deleteWebhook")}
                      aria-label={commonT("deleteWebhook")}
                      onClick={() => setDeleteTarget(wh)}
                    >
                      <Icon name="trash3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      </Collapsible>

      <ConfirmModal
        open={deleteTarget !== null}
        question={
          deleteTarget ? commonT("confirmDeleteWebhook", deleteTarget.label) : ""
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await onDelete(deleteTarget.id);
          onToast(deletedToast);
        }}
      />
    </>
  );
}

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  ariaLabel: string;
  countLabel?: string;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  ariaLabel,
  countLabel,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) {
    if (!countLabel) return null;
    return (
      <p className="text-body-secondary small mt-2 mb-0 text-end">
        {countLabel}
      </p>
    );
  }

  const centerText = countLabel
    ? `${commonT("pageOf", currentPage, totalPages)} · ${countLabel}`
    : commonT("pageOf", currentPage, totalPages);

  return (
    <nav
      aria-label={ariaLabel}
      className="mt-3 d-flex align-items-center justify-content-end gap-3"
    >
      <span className="text-body-secondary small">{centerText}</span>
      <ul className="pagination pagination-sm mb-0">
        <li className={`page-item ${currentPage <= 1 ? "disabled" : ""}`}>
          <button
            type="button"
            className="page-link"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          >
            {commonT("prevPage")}
          </button>
        </li>
        <li
          className={`page-item ${currentPage >= totalPages ? "disabled" : ""}`}
        >
          <button
            type="button"
            className="page-link"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          >
            {commonT("nextPage")}
          </button>
        </li>
      </ul>
    </nav>
  );
}

export interface ColorOption {
  value: string;
  label: string;
}

export const COLOR_PALETTE: readonly ColorOption[] = [
  { value: "#dc3545", label: "Rojo" },
  { value: "#fd7e14", label: "Naranja" },
  { value: "#ffc107", label: "Amarillo" },
  { value: "#198754", label: "Verde" },
  { value: "#0dcaf0", label: "Cian" },
  { value: "#0d6efd", label: "Azul" },
  { value: "#6f42c1", label: "Violeta" },
  { value: "#d63384", label: "Rosa" },
];

export interface ColorDotProps {
  color?: string | null;
  size?: string;
}

export function ColorDot({ color, size = "0.625rem" }: ColorDotProps) {
  if (!color) return null;
  return (
    <span
      className="rounded-circle flex-shrink-0 d-inline-block"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
      }}
    />
  );
}

export interface OptionGroupItem<T extends string> {
  value: T;
  content: React.ReactNode;
  title?: string;
  ariaLabel?: string;
}

export interface OptionGroupProps<T extends string> {
  label: string;
  value: T;
  options: readonly OptionGroupItem<T>[];
  onChange: (value: T) => void;
}

export function OptionGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: OptionGroupProps<T>) {
  return (
    <div className="mb-3">
      <label className="form-label small fw-medium d-block">{label}</label>
      <div className="overflow-x-auto">
        <div
          className="btn-group align-top"
          style={{ minWidth: "100%" }}
          role="group"
          aria-label={label}
        >
          {options.map((opt) => {
            const active = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`btn ${active ? "btn-secondary" : "btn-outline-secondary"} d-flex align-items-center justify-content-center gap-2 px-2 py-2 text-nowrap`}
                aria-pressed={active}
                title={opt.title}
                aria-label={opt.ariaLabel}
                onClick={() => onChange(opt.value)}
              >
                {opt.content}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface ColorPickerProps {
  value: string | null;
  onChange: (color: string | null) => void;
  name?: string;
  label?: string;
}

export function ColorPicker({
  value,
  onChange,
  label = commonT("colorLabel"),
}: ColorPickerProps) {
  const options: OptionGroupItem<string>[] = [
    {
      value: "",
      title: commonT("colorNone"),
      ariaLabel: commonT("colorNone"),
      content: <Icon name="slash-circle" />,
    },
    ...COLOR_PALETTE.map((c) => ({
      value: c.value,
      title: c.label,
      ariaLabel: c.label,
      content: (
        <span
          className="rounded-circle d-inline-block"
          style={{
            width: "1rem",
            height: "1rem",
            backgroundColor: c.value,
          }}
        />
      ),
    })),
  ];

  return (
    <OptionGroup
      label={label}
      value={value ?? ""}
      options={options}
      onChange={(next) => onChange(next || null)}
    />
  );
}

export interface FooterProps {
  appName: string;
  exportPrefix: string;
  onExport: () => Promise<unknown>;
  children?: React.ReactNode;
}

export function Footer({
  appName,
  exportPrefix,
  onExport,
  children,
}: FooterProps) {
  const handleExport = async () => {
    const data = await onExport();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exportPrefix}-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <footer className="mt-auto">
      <div className="container">
        <div className="border-top py-3 d-flex align-items-center justify-content-between text-body-secondary small">
          <span>
            {appName} <span className="opacity-75">v{version}</span>
          </span>
          <div className="d-flex align-items-center gap-3">
            {children}
            <button
              type="button"
              className="btn btn-link btn-sm text-body-secondary text-decoration-none p-0 d-inline-flex align-items-center gap-1"
              onClick={() => void handleExport()}
            >
              <Icon name="download" />
              <span>{commonT("exportJson")}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
