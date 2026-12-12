import type { ReminderRecord } from "./db.ts";
import { todayISO } from "./types.ts";

export type ReminderStatus = "overdue" | "soon" | "ok" | "completed";
export type ConditionStatus = "overdue" | "soon" | "ok";

export interface EvaluatedReminder {
  reminder: ReminderRecord;
  status: ReminderStatus;
  daysRemaining: number | null;
  distanceRemaining: number | null;
  dateStatus: ConditionStatus | null;
  distanceStatus: ConditionStatus | null;
  isRecurring: boolean;
}

const MS_PER_DAY = 86_400_000;
const MAX_SOON_DAYS = 30;
const MAX_SOON_KM = 1000;
const MAX_SOON_MI = 600;

function parseISODateUTC(iso: string): [number, number, number] | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return [year, month, day];
}

export function addMonthsISO(isoDate: string, months: number): string {
  const parts = parseISODateUTC(isoDate);
  if (!parts) return isoDate;
  const [year, month, day] = parts;
  const totalMonths = year * 12 + (month - 1) + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12; // 0-based
  const maxDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, maxDay);
  const y = String(targetYear).padStart(4, "0");
  const m = String(targetMonth + 1).padStart(2, "0");
  const d = String(clampedDay).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysBetweenISO(fromISO: string, toISO: string): number | null {
  const from = parseISODateUTC(fromISO);
  const to = parseISODateUTC(toISO);
  if (!from || !to) return null;
  const fromMs = Date.UTC(from[0], from[1] - 1, from[2]);
  const toMs = Date.UTC(to[0], to[1] - 1, to[2]);
  return Math.round((toMs - fromMs) / MS_PER_DAY);
}

export function getCurrentOdometer(
  fuelLogs: readonly { odometer: number }[],
  expenses: readonly { odometer?: number | null }[]
): number | null {
  let max: number | null = null;
  for (const log of fuelLogs) {
    if (Number.isFinite(log.odometer) && log.odometer >= 0) {
      if (max === null || log.odometer > max) max = log.odometer;
    }
  }
  for (const exp of expenses) {
    if (
      exp.odometer !== null &&
      exp.odometer !== undefined &&
      Number.isFinite(exp.odometer) &&
      exp.odometer >= 0
    ) {
      if (max === null || exp.odometer > max) max = exp.odometer;
    }
  }
  return max;
}

export function isRecurringReminder(
  reminder: Pick<ReminderRecord, "interval_months" | "interval_distance">
): boolean {
  return (
    (reminder.interval_months !== null &&
      reminder.interval_months !== undefined &&
      reminder.interval_months > 0) ||
    (reminder.interval_distance !== null &&
      reminder.interval_distance !== undefined &&
      reminder.interval_distance > 0)
  );
}

function getSoonDaysThreshold(intervalMonths?: number | null): number {
  if (intervalMonths && intervalMonths > 0) {
    return Math.max(1, Math.min(MAX_SOON_DAYS, Math.round(intervalMonths * 30 * 0.2)));
  }
  return MAX_SOON_DAYS;
}

function getSoonDistanceThreshold(
  distanceUnit: "km" | "mi",
  intervalDistance?: number | null
): number {
  const maxThreshold = distanceUnit === "mi" ? MAX_SOON_MI : MAX_SOON_KM;
  if (intervalDistance && intervalDistance > 0) {
    return Math.max(1, Math.min(maxThreshold, Math.round(intervalDistance * 0.15)));
  }
  return maxThreshold;
}

const CONDITION_RANK: Record<ConditionStatus, number> = {
  overdue: 0,
  soon: 1,
  ok: 2,
};

const STATUS_RANK: Record<ReminderStatus, number> = {
  overdue: 0,
  soon: 1,
  ok: 2,
  completed: 3,
};

export function evaluateReminder(
  reminder: ReminderRecord,
  currentOdometer: number | null,
  today: string = todayISO(),
  distanceUnit: "km" | "mi" = "km"
): EvaluatedReminder {
  const recurring = isRecurringReminder(reminder);

  if (reminder.completed === 1) {
    return {
      reminder,
      status: "completed",
      daysRemaining: null,
      distanceRemaining: null,
      dateStatus: null,
      distanceStatus: null,
      isRecurring: recurring,
    };
  }

  let daysRemaining: number | null = null;
  let dateStatus: ConditionStatus | null = null;
  if (reminder.due_date) {
    daysRemaining = daysBetweenISO(today, reminder.due_date);
    if (daysRemaining !== null) {
      if (daysRemaining <= 0) {
        dateStatus = "overdue";
      } else if (daysRemaining <= getSoonDaysThreshold(reminder.interval_months)) {
        dateStatus = "soon";
      } else {
        dateStatus = "ok";
      }
    }
  }

  let distanceRemaining: number | null = null;
  let distanceStatus: ConditionStatus | null = null;
  if (
    reminder.due_odometer !== null &&
    reminder.due_odometer !== undefined &&
    currentOdometer !== null
  ) {
    distanceRemaining = Math.round(reminder.due_odometer - currentOdometer);
    if (distanceRemaining <= 0) {
      distanceStatus = "overdue";
    } else if (
      distanceRemaining <=
      getSoonDistanceThreshold(distanceUnit, reminder.interval_distance)
    ) {
      distanceStatus = "soon";
    } else {
      distanceStatus = "ok";
    }
  }

  let status: ReminderStatus = "ok";
  if (dateStatus && distanceStatus) {
    status =
      CONDITION_RANK[dateStatus] <= CONDITION_RANK[distanceStatus]
        ? dateStatus
        : distanceStatus;
  } else if (dateStatus) {
    status = dateStatus;
  } else if (distanceStatus) {
    status = distanceStatus;
  }

  return {
    reminder,
    status,
    daysRemaining,
    distanceRemaining,
    dateStatus,
    distanceStatus,
    isRecurring: recurring,
  };
}

function urgencyMetric(item: EvaluatedReminder): number {
  const scores: number[] = [];
  if (item.daysRemaining !== null) {
    scores.push(item.daysRemaining / MAX_SOON_DAYS);
  }
  if (item.distanceRemaining !== null) {
    scores.push(item.distanceRemaining / MAX_SOON_KM);
  }
  return scores.length > 0 ? Math.min(...scores) : Number.POSITIVE_INFINITY;
}

export function sortEvaluatedReminders(
  items: readonly EvaluatedReminder[]
): EvaluatedReminder[] {
  return [...items].sort((a, b) => {
    const rankDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (rankDiff !== 0) return rankDiff;
    const urgencyDiff = urgencyMetric(a) - urgencyMetric(b);
    if (urgencyDiff !== 0) return urgencyDiff;
    return a.reminder.title.localeCompare(b.reminder.title);
  });
}

export function computeCompletedReminder(
  reminder: ReminderRecord,
  currentOdometer: number | null,
  today: string = todayISO()
): {
  due_date: string | null;
  due_odometer: number | null;
  completed: number;
} {
  if (!isRecurringReminder(reminder)) {
    return {
      due_date: reminder.due_date ?? null,
      due_odometer: reminder.due_odometer ?? null,
      completed: 1,
    };
  }

  const nextDueDate =
    reminder.interval_months && reminder.interval_months > 0
      ? addMonthsISO(today, reminder.interval_months)
      : null;

  let nextDueOdometer: number | null = null;
  if (reminder.interval_distance && reminder.interval_distance > 0) {
    const baseOdometer =
      currentOdometer ?? reminder.due_odometer ?? 0;
    nextDueOdometer = Math.round(baseOdometer + reminder.interval_distance);
  }

  return {
    due_date: nextDueDate,
    due_odometer: nextDueOdometer,
    completed: 0,
  };
}
