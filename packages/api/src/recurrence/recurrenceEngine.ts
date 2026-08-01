// ============================================================
// Clarity — Recurrence Engine
// Calculates next_due_date after a bill occurrence is paid.
// Pure functions; no side effects; no Supabase calls.
// ============================================================

import {
  addDays,
  addWeeks,
  addMonths,
  addQuarters,
  addYears,
  parseISO,
  isAfter,
  isBefore,
  startOfDay,
  format,
} from 'date-fns';

import type { RecurrenceType, RecurrenceUnit } from '../types/database.types';

// ── Types ─────────────────────────────────────────────────────

export type RecurrenceParams = {
  recurrenceType:     RecurrenceType;
  recurrenceInterval: number | null;
  recurrenceUnit:     RecurrenceUnit | null;
  recurrenceEndDate:  string | null;   // ISO date YYYY-MM-DD
};

export type NextDueDateResult =
  | { hasNext: true;  nextDueDate: string }  // YYYY-MM-DD
  | { hasNext: false; nextDueDate: null };    // one_time or past end date

// ── Core function ─────────────────────────────────────────────

/**
 * Given a bill's recurrence config and the date of the most-recently-paid
 * occurrence, returns the next due date.
 *
 * @param params       - The bill's recurrence fields
 * @param paidDueDate  - The due_date of the occurrence just paid (YYYY-MM-DD)
 * @returns            - { hasNext, nextDueDate }
 *
 * Rules:
 *  - one_time        → always hasNext: false (nothing more to schedule)
 *  - recurring types → advance by one period from paidDueDate
 *  - custom          → advance by recurrenceInterval recurrenceUnits
 *  - if recurrenceEndDate is set and next > endDate → hasNext: false
 */
export function calculateNextDueDate(
  params: RecurrenceParams,
  paidDueDate: string,
): NextDueDateResult {
  const { recurrenceType, recurrenceInterval, recurrenceUnit, recurrenceEndDate } = params;

  // One-time bills are never rescheduled
  if (recurrenceType === 'one_time') {
    return { hasNext: false, nextDueDate: null };
  }

  const from = startOfDay(parseISO(paidDueDate));
  let next: Date;

  switch (recurrenceType) {
    case 'daily':
      next = addDays(from, 1);
      break;

    case 'weekly':
      next = addWeeks(from, 1);
      break;

    case 'bi_weekly':
      next = addWeeks(from, 2);
      break;

    case 'monthly':
      next = addMonths(from, 1);
      break;

    case 'quarterly':
      next = addQuarters(from, 1);
      break;

    case 'yearly':
      next = addYears(from, 1);
      break;

    case 'custom': {
      if (recurrenceInterval == null || recurrenceUnit == null) {
        throw new Error(
          `Bill with recurrenceType "custom" must have recurrenceInterval and recurrenceUnit set.`,
        );
      }
      next = advanceByCustomInterval(from, recurrenceInterval, recurrenceUnit);
      break;
    }

    default:
      // TypeScript exhaustiveness guard
      throw new Error(`Unhandled recurrenceType: ${recurrenceType as string}`);
  }

  // Check against end date
  if (recurrenceEndDate) {
    const endDate = startOfDay(parseISO(recurrenceEndDate));
    if (isAfter(next, endDate) || isSameDay(next, endDate) === false && isAfter(next, endDate)) {
      // next is strictly after endDate → no more occurrences
      if (isAfter(next, endDate)) {
        return { hasNext: false, nextDueDate: null };
      }
    }
  }

  return { hasNext: true, nextDueDate: formatDate(next) };
}

// ── Helper: custom interval ───────────────────────────────────

function advanceByCustomInterval(
  from: Date,
  interval: number,
  unit: RecurrenceUnit,
): Date {
  switch (unit) {
    case 'days':   return addDays(from, interval);
    case 'weeks':  return addWeeks(from, interval);
    case 'months': return addMonths(from, interval);
    default:
      throw new Error(`Unhandled recurrenceUnit: ${unit as string}`);
  }
}

// ── Helper: isSameDay (avoids importing from date-fns to keep bundle lean) ──

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth()    === b.getMonth()    &&
    a.getDate()     === b.getDate()
  );
}

// ── Helper: format to YYYY-MM-DD ─────────────────────────────

function formatDate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

// ── Convenience: get next due dates for a range ───────────────

/**
 * Returns up to `count` future occurrences of a recurring bill,
 * starting from `fromDueDate`.
 *
 * Useful for the calendar view to show upcoming bill dates.
 */
export function getFutureOccurrences(
  params: RecurrenceParams,
  fromDueDate: string,
  count: number,
): string[] {
  if (params.recurrenceType === 'one_time') return [];

  const occurrences: string[] = [];
  let current = fromDueDate;

  for (let i = 0; i < count; i++) {
    const result = calculateNextDueDate(params, current);
    if (!result.hasNext) break;
    occurrences.push(result.nextDueDate);
    current = result.nextDueDate;
  }

  return occurrences;
}

/**
 * Returns all occurrences of a bill that fall within [startDate, endDate].
 * Useful for the monthly summary screen.
 *
 * @param params      - The bill's recurrence config
 * @param firstDueDate - The bill's original due_date (YYYY-MM-DD)
 * @param startDate   - Range start (YYYY-MM-DD), inclusive
 * @param endDate     - Range end   (YYYY-MM-DD), inclusive
 * @param maxIter     - Safety limit to prevent infinite loops (default 500)
 */
export function getOccurrencesInRange(
  params: RecurrenceParams,
  firstDueDate: string,
  startDate: string,
  endDate: string,
  maxIter = 500,
): string[] {
  const start = startOfDay(parseISO(startDate));
  const end   = startOfDay(parseISO(endDate));
  const results: string[] = [];

  let current = startOfDay(parseISO(firstDueDate));
  let iterations = 0;

  // Fast-forward past occurrences before the window
  while (isBefore(current, start) && iterations < maxIter) {
    if (params.recurrenceType === 'one_time') break;
    const result = calculateNextDueDate(params, formatDate(current));
    if (!result.hasNext) return results;
    current = startOfDay(parseISO(result.nextDueDate));
    iterations++;
  }

  // Collect all occurrences within [start, end]
  while (!isAfter(current, end) && iterations < maxIter) {
    if (!isBefore(current, start)) {
      results.push(formatDate(current));
    }
    if (params.recurrenceType === 'one_time') break;
    const result = calculateNextDueDate(params, formatDate(current));
    if (!result.hasNext) break;
    current = startOfDay(parseISO(result.nextDueDate));
    iterations++;
  }

  return results;
}
