import React, { useEffect, useRef, useState } from "react";
import { t } from "../i18n/es.ts";
import { Icon } from "./Icon.tsx";

interface NavbarProps {
  user: string;
  isOnline: boolean;
  isSyncing: boolean;
  unsyncedCount: number;
  theme: "dark" | "light";
  onTriggerSync: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
}

export function Navbar({
  user,
  isOnline,
  isSyncing,
  unsyncedCount,
  theme,
  onTriggerSync,
  onToggleTheme,
  onLogout,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <nav className="navbar navbar-expand bg-body border-0 app-navbar">
      <div className="container">
        <a
          href="#/"
          className="navbar-brand fw-semibold d-flex align-items-center gap-2 text-decoration-none"
        >
          <img src="/icon.svg" alt="" width={24} height={24} className="rounded-2" />
          {t("appName")}
        </a>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-sm btn-link text-decoration-none text-body-secondary px-2"
            title={t("syncNow")}
            onClick={onTriggerSync}
          >
            <small>
              {isSyncing && t("syncing")}
              {!isSyncing && !isOnline && t("offline", unsyncedCount)}
              {!isSyncing && isOnline && unsyncedCount > 0 && t("unsynced", unsyncedCount)}
              {!isSyncing && isOnline && unsyncedCount === 0 && t("synced")}
            </small>
          </button>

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
              <ul className="dropdown-menu dropdown-menu-end show shadow-sm border mt-2">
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
                      {theme === "dark" ? t("switchToLight") : t("switchToDark")}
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
                    <span>{t("logout")}</span>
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
