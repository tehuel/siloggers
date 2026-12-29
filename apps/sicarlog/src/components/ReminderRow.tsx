import { Icon } from "@siloggers/core/ui";
import type { ReminderRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import type { EvaluatedReminder } from "../reminders.ts";
import { formatNumber, formatShortDate } from "../types.ts";

interface ReminderRowProps {
  evaluated: EvaluatedReminder;
  distanceUnit: "km" | "mi";
  isShared?: boolean;
  compact?: boolean;
  onComplete?: (reminder: ReminderRecord) => void;
  onRemove?: (reminder: ReminderRecord) => void;
}

function formatDistanceSummary(
  evaluated: EvaluatedReminder,
  distanceUnit: "km" | "mi"
): string | null {
  const { reminder, distanceRemaining } = evaluated;
  if (reminder.due_odometer === null || reminder.due_odometer === undefined) {
    return null;
  }
  const targetStr = formatNumber(reminder.due_odometer);
  if (distanceRemaining === null) {
    return t("reminderAtDistance", targetStr, distanceUnit);
  }
  if (distanceRemaining === 0) {
    return `${t("reminderDueNow")} (${targetStr} ${distanceUnit})`;
  }
  if (distanceRemaining < 0) {
    return `${t(
      "reminderOverdueDistance",
      formatNumber(Math.abs(distanceRemaining)),
      distanceUnit
    )} (${targetStr} ${distanceUnit})`;
  }
  return `${t(
    "reminderInDistance",
    formatNumber(distanceRemaining),
    distanceUnit
  )} (${targetStr} ${distanceUnit})`;
}

function formatDateSummary(evaluated: EvaluatedReminder): string | null {
  const { reminder, daysRemaining } = evaluated;
  if (!reminder.due_date) return null;
  const dateStr = formatShortDate(reminder.due_date);
  if (daysRemaining === null) return dateStr;
  if (daysRemaining === 0) return `${t("reminderDueToday")} (${dateStr})`;
  if (daysRemaining < 0) {
    return `${t("reminderOverdueDays", Math.abs(daysRemaining))} (${dateStr})`;
  }
  const remaining =
    daysRemaining >= 45
      ? t("reminderInMonths", Math.round(daysRemaining / 30))
      : t("reminderInDays", daysRemaining);
  return `${remaining} (${dateStr})`;
}

function formatRecurrence(
  reminder: ReminderRecord,
  distanceUnit: "km" | "mi"
): string | null {
  const months = reminder.interval_months ?? 0;
  const dist = reminder.interval_distance ?? 0;
  if (months > 0 && dist > 0) {
    return t("reminderEveryBoth", formatNumber(dist), distanceUnit, months);
  }
  if (dist > 0) {
    return t("reminderEveryDistance", formatNumber(dist), distanceUnit);
  }
  if (months > 0) {
    return t("reminderEveryMonths", months);
  }
  return null;
}

export function ReminderRow({
  evaluated,
  distanceUnit,
  isShared = false,
  compact = false,
  onComplete,
  onRemove,
}: ReminderRowProps) {
  const { reminder, status } = evaluated;
  const isCompleted = status === "completed";

  const summaryParts = isCompleted
    ? [
        reminder.due_odometer != null
          ? `${formatNumber(reminder.due_odometer)} ${distanceUnit}`
          : null,
        reminder.due_date ? formatShortDate(reminder.due_date) : null,
      ].filter(Boolean)
    : [
        formatDistanceSummary(evaluated, distanceUnit),
        formatDateSummary(evaluated),
      ].filter(Boolean);

  const recurrence = !compact ? formatRecurrence(reminder, distanceUnit) : null;
  const metaParts = [
    recurrence,
    !compact && isShared ? reminder.user_id : null,
    !compact && reminder.synced === 0 ? t("localBadge") : null,
  ].filter(Boolean);

  return (
    <div className="list-group-item border-0 px-3 py-2 d-flex align-items-center justify-content-between gap-3">
      <div className="min-w-0">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span
            className={
              isCompleted
                ? "fw-medium text-body-secondary text-decoration-line-through"
                : "fw-semibold"
            }
          >
            {reminder.title}
          </span>
          {status === "overdue" && (
            <span className="badge text-bg-danger fw-normal">
              {t("reminderStatusOverdue")}
            </span>
          )}
          {status === "soon" && (
            <span className="badge text-bg-warning fw-normal">
              {t("reminderStatusSoon")}
            </span>
          )}
        </div>
        {summaryParts.length > 0 && (
          <div
            className={`small ${
              status === "overdue"
                ? "text-danger"
                : status === "soon"
                  ? "text-warning-emphasis"
                  : "text-body-secondary"
            }`}
          >
            {summaryParts.join(" · ")}
          </div>
        )}
        {!compact && reminder.notes && (
          <div className="small text-body-secondary">{reminder.notes}</div>
        )}
        {metaParts.length > 0 && (
          <div className="small text-body-secondary">
            {metaParts.join(" · ")}
          </div>
        )}
      </div>

      <div className="d-inline-flex align-items-center gap-1 flex-shrink-0">
        {!isCompleted && onComplete && (
          <button
            type="button"
            className="btn btn-link btn-sm text-body-secondary p-1 text-decoration-none lh-1"
            onClick={() => onComplete(reminder)}
            title={t("completeReminderAction")}
            aria-label={t("completeReminderAction")}
          >
            <Icon name="check2-circle" />
          </button>
        )}
        {!compact && (
          <a
            href={`#/reminders/${encodeURIComponent(reminder.id)}/edit`}
            className="btn btn-link btn-sm text-body-secondary p-1 text-decoration-none lh-1"
            title={t("editAction")}
            aria-label={t("editAction")}
          >
            <Icon name="pencil" />
          </a>
        )}
        {!compact && onRemove && (
          <button
            type="button"
            className="btn btn-link btn-sm link-danger p-1 text-decoration-none lh-1"
            onClick={() => onRemove(reminder)}
            title={t("deleteAction")}
            aria-label={t("deleteAction")}
          >
            <Icon name="trash3" />
          </button>
        )}
      </div>
    </div>
  );
}
