import React from "react";
import { t } from "../i18n/es.ts";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  ariaLabel: string;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  ariaLabel,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label={ariaLabel} className="mt-3">
      <ul className="pagination pagination-sm justify-content-between align-items-center mb-0">
        <li className={`page-item ${currentPage <= 1 ? "disabled" : ""}`}>
          <button
            type="button"
            className="page-link"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          >
            {t("prevPage")}
          </button>
        </li>
        <li className="text-body-secondary small">
          {t("pageOf", currentPage, totalPages)}
        </li>
        <li
          className={`page-item ${currentPage >= totalPages ? "disabled" : ""}`}
        >
          <button
            type="button"
            className="page-link"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          >
            {t("nextPage")}
          </button>
        </li>
      </ul>
    </nav>
  );
}
