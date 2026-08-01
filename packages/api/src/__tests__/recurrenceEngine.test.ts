// ============================================================
// Recurrence Engine — Jest Tests
// ============================================================

import {
  calculateNextDueDate,
  getFutureOccurrences,
  getOccurrencesInRange,
} from '../recurrence/recurrenceEngine';
import type { RecurrenceParams } from '../recurrence/recurrenceEngine';

// ── Helpers ───────────────────────────────────────────────────

function params(overrides: Partial<RecurrenceParams> = {}): RecurrenceParams {
  return {
    recurrenceType:     'monthly',
    recurrenceInterval: null,
    recurrenceUnit:     null,
    recurrenceEndDate:  null,
    ...overrides,
  };
}

// ── one_time ──────────────────────────────────────────────────

describe('one_time', () => {
  it('always returns hasNext: false', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'one_time' }),
      '2025-05-15',
    );
    expect(result.hasNext).toBe(false);
    expect(result.nextDueDate).toBeNull();
  });
});

// ── daily ─────────────────────────────────────────────────────

describe('daily', () => {
  it('advances by 1 day', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'daily' }),
      '2025-05-15',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-05-16' });
  });

  it('crosses month boundary correctly', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'daily' }),
      '2025-01-31',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-02-01' });
  });
});

// ── weekly ────────────────────────────────────────────────────

describe('weekly', () => {
  it('advances by 7 days', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'weekly' }),
      '2025-05-01',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-05-08' });
  });
});

// ── bi_weekly ─────────────────────────────────────────────────

describe('bi_weekly', () => {
  it('advances by 14 days', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'bi_weekly' }),
      '2025-05-01',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-05-15' });
  });
});

// ── monthly ───────────────────────────────────────────────────

describe('monthly', () => {
  it('advances by 1 month (same day)', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'monthly' }),
      '2025-05-15',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-06-15' });
  });

  it('handles January → February on non-leap year (clamps to Feb 28)', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'monthly' }),
      '2025-01-31',
    );
    // date-fns clamps day-31 → Feb 28 on 2025 (non-leap)
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-02-28' });
  });

  it('handles January → February on leap year (clamps to Feb 29)', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'monthly' }),
      '2024-01-31',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2024-02-29' });
  });

  it('handles end-of-month march (30 → April 30)', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'monthly' }),
      '2025-03-30',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-04-30' });
  });

  it('crosses year boundary (December → January)', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'monthly' }),
      '2025-12-15',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2026-01-15' });
  });
});

// ── quarterly ─────────────────────────────────────────────────

describe('quarterly', () => {
  it('advances by 3 months', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'quarterly' }),
      '2025-01-15',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-04-15' });
  });

  it('Q4 → Q1 next year', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'quarterly' }),
      '2025-10-01',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2026-01-01' });
  });
});

// ── yearly ────────────────────────────────────────────────────

describe('yearly', () => {
  it('advances by 1 year', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'yearly' }),
      '2025-05-15',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2026-05-15' });
  });

  it('handles Feb 29 on leap year → Feb 28 on non-leap year', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'yearly' }),
      '2024-02-29',
    );
    // 2025 is not a leap year
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-02-28' });
  });
});

// ── custom ────────────────────────────────────────────────────

describe('custom', () => {
  it('advances by N days', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'custom', recurrenceInterval: 10, recurrenceUnit: 'days' }),
      '2025-05-01',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-05-11' });
  });

  it('advances by N weeks', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'custom', recurrenceInterval: 3, recurrenceUnit: 'weeks' }),
      '2025-05-01',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-05-22' });
  });

  it('advances by N months', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'custom', recurrenceInterval: 2, recurrenceUnit: 'months' }),
      '2025-05-01',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-07-01' });
  });

  it('throws when interval is missing', () => {
    expect(() =>
      calculateNextDueDate(
        params({ recurrenceType: 'custom', recurrenceInterval: null, recurrenceUnit: 'days' }),
        '2025-05-01',
      ),
    ).toThrow('recurrenceInterval');
  });

  it('throws when unit is missing', () => {
    expect(() =>
      calculateNextDueDate(
        params({ recurrenceType: 'custom', recurrenceInterval: 5, recurrenceUnit: null }),
        '2025-05-01',
      ),
    ).toThrow('recurrenceUnit');
  });
});

// ── recurrenceEndDate ─────────────────────────────────────────

describe('recurrenceEndDate', () => {
  it('returns hasNext: false when next date is after end date', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'monthly', recurrenceEndDate: '2025-05-31' }),
      '2025-05-01',
    );
    // Next would be June 1, which is after May 31 end date
    expect(result.hasNext).toBe(false);
    expect(result.nextDueDate).toBeNull();
  });

  it('returns hasNext: true when next date is before end date', () => {
    const result = calculateNextDueDate(
      params({ recurrenceType: 'monthly', recurrenceEndDate: '2025-12-31' }),
      '2025-05-01',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-06-01' });
  });

  it('returns hasNext: true when next date exactly equals end date', () => {
    // End date is June 1 — next monthly from May 1 is June 1 → still valid
    const result = calculateNextDueDate(
      params({ recurrenceType: 'monthly', recurrenceEndDate: '2025-06-01' }),
      '2025-05-01',
    );
    expect(result).toEqual({ hasNext: true, nextDueDate: '2025-06-01' });
  });
});

// ── getFutureOccurrences ──────────────────────────────────────

describe('getFutureOccurrences', () => {
  it('returns N future dates for a monthly bill', () => {
    const results = getFutureOccurrences(
      params({ recurrenceType: 'monthly' }),
      '2025-01-15',
      3,
    );
    expect(results).toEqual(['2025-02-15', '2025-03-15', '2025-04-15']);
  });

  it('returns [] for one_time', () => {
    const results = getFutureOccurrences(
      params({ recurrenceType: 'one_time' }),
      '2025-01-15',
      5,
    );
    expect(results).toEqual([]);
  });

  it('stops early when end date is hit', () => {
    const results = getFutureOccurrences(
      params({ recurrenceType: 'monthly', recurrenceEndDate: '2025-03-31' }),
      '2025-01-15',
      6,
    );
    // Feb 15 and Mar 15 are in range; Apr 15 is after end → stop
    expect(results).toEqual(['2025-02-15', '2025-03-15']);
  });
});

// ── getOccurrencesInRange ─────────────────────────────────────

describe('getOccurrencesInRange', () => {
  it('returns dates within the window for a weekly bill', () => {
    const results = getOccurrencesInRange(
      params({ recurrenceType: 'weekly' }),
      '2025-05-01',  // first due date
      '2025-05-01',  // window start
      '2025-05-31',  // window end
    );
    // May 1, 8, 15, 22, 29 → all fall within May
    expect(results).toEqual([
      '2025-05-01',
      '2025-05-08',
      '2025-05-15',
      '2025-05-22',
      '2025-05-29',
    ]);
  });

  it('first due date is before the window — fast-forwards correctly', () => {
    const results = getOccurrencesInRange(
      params({ recurrenceType: 'monthly' }),
      '2025-01-15',   // bill started in January
      '2025-05-01',   // we only want May
      '2025-05-31',
    );
    expect(results).toEqual(['2025-05-15']);
  });

  it('returns [] for one_time bill outside the window', () => {
    const results = getOccurrencesInRange(
      params({ recurrenceType: 'one_time' }),
      '2025-03-10',   // one-time bill due in March
      '2025-05-01',
      '2025-05-31',
    );
    expect(results).toEqual([]);
  });

  it('includes one_time bill when its due date is within the window', () => {
    const results = getOccurrencesInRange(
      params({ recurrenceType: 'one_time' }),
      '2025-05-10',
      '2025-05-01',
      '2025-05-31',
    );
    expect(results).toEqual(['2025-05-10']);
  });

  it('respects end date — stops before window end if bill ends', () => {
    const results = getOccurrencesInRange(
      params({ recurrenceType: 'monthly', recurrenceEndDate: '2025-05-15' }),
      '2025-03-15',
      '2025-03-01',
      '2025-07-31',
    );
    // Mar 15, Apr 15, May 15 (= end date, still included) → Jun 15 is blocked
    expect(results).toEqual(['2025-03-15', '2025-04-15', '2025-05-15']);
  });
});
