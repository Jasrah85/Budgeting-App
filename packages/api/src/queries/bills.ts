import { useQuery } from '@tanstack/react-query';
import { supabase } from '../client';
import type { Bill, BillsFilter, BillWithStatus } from '../types/models';
import type { BillRow } from '../types/database.types';

// ── Query key factory ─────────────────────────────────────────

export const billKeys = {
  all:     ()                            => ['bills']                        as const,
  list:    (filter?: BillsFilter)        => ['bills', 'list', filter]        as const,
  detail:  (id: string)                  => ['bills', 'detail', id]          as const,
  due:     (from: string, to: string)    => ['bills', 'due', from, to]       as const,
  overdue: ()                            => ['bills', 'overdue']             as const,
};

// ── Row → Model mapper ────────────────────────────────────────

export function mapBillRow(row: BillRow & { category?: { id: string; name: string; icon: string; color: string; parent_id?: string | null } | null }): Bill {
  return {
    id:                 row.id,
    householdId:        row.household_id,
    createdBy:          row.created_by,
    categoryId:         row.category_id,
    accountId:          row.account_id,
    name:               row.name,
    amount:             row.amount,
    currency:           row.currency,
    notes:              row.notes,
    isShared:           row.is_shared,
    logoUrl:            row.logo_url,
    recurrenceType:     row.recurrence_type,
    recurrenceInterval: row.recurrence_interval,
    recurrenceUnit:     row.recurrence_unit,
    recurrenceEndDate:  row.recurrence_end_date,
    dueDate:            row.due_date,
    nextDueDate:        row.next_due_date,
    isActive:           row.is_active,
    createdAt:          row.created_at,
    updatedAt:          row.updated_at,
    category: row.category ? {
      id:          row.category.id,
      householdId: row.household_id,
      parentId:    row.category.parent_id ?? null,
      name:        row.category.name,
      icon:        row.category.icon,
      color:       row.category.color,
      isDefault:   false,
      sortOrder:   0,
      createdAt:   row.created_at,
    } : undefined,
  };
}

// ── Compute display status fields ─────────────────────────────

export function addBillStatus(bill: Bill): BillWithStatus {
  const today    = new Date();
  today.setHours(0, 0, 0, 0);
  const due      = bill.nextDueDate ?? bill.dueDate;
  const dueDate  = new Date(due);
  const sevenOut = new Date(today);
  sevenOut.setDate(sevenOut.getDate() + 7);

  return {
    ...bill,
    isOverdue:       dueDate < today,
    isDueSoon:       dueDate >= today && dueDate <= sevenOut,
    isPaidThisCycle: false,
  };
}

// ── Core fetch function ───────────────────────────────────────
//
// When filter.householdId is provided, results are scoped to that
// household (own bills + shared bills in that household).
//
// When omitted, all bills visible to the user across every household
// are returned (useful for cross-household searches/reports).

async function fetchBills(filter: BillsFilter = {}): Promise<Bill[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  let query = supabase
    .from('bills')
    .select(`
      *,
      category:categories(id, name, icon, color, parent_id)
    `)
    .order('next_due_date', { ascending: true, nullsFirst: false })
    .order('due_date', { ascending: true });

  if (filter.householdId) {
    // Scoped to one household: own bills + shared bills in that household
    query = query
      .eq('household_id', filter.householdId)
      .or(`created_by.eq.${user.id},is_shared.eq.true`);
  } else {
    // All households: build OR across every household the user belongs to
    const { data: memberships } = await supabase
      .from('household_members')
      .select('household_id')
      .eq('user_id', user.id);

    const householdIds = (memberships ?? []).map((m) => m.household_id);

    if (householdIds.length === 0) {
      query = query.eq('created_by', user.id);
    } else {
      const sharedClauses = householdIds
        .map((id) => `and(is_shared.eq.true,household_id.eq.${id})`)
        .join(',');
      query = query.or(`created_by.eq.${user.id},${sharedClauses}`);
    }
  }

  if (filter.isActive !== undefined)   query = query.eq('is_active', filter.isActive);
  if (filter.isShared !== undefined)   query = query.eq('is_shared', filter.isShared);
  if (filter.categoryId)               query = query.eq('category_id', filter.categoryId);
  if (filter.dueDateFrom)              query = query.gte('next_due_date', filter.dueDateFrom);
  if (filter.dueDateTo)                query = query.lte('next_due_date', filter.dueDateTo);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(mapBillRow);
}

/** All active bills visible to the current user (own + shared). */
export function useBills(filter: BillsFilter = { isActive: true }) {
  return useQuery({
    queryKey: billKeys.list(filter),
    queryFn:  () => fetchBills(filter),
    staleTime: 60_000,
  });
}

/** Bills due this calendar month. */
export function useBillsDueThisMonth(householdId?: string) {
  const now   = new Date();
  const from  = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]!;
  const to    = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]!;
  const filter: BillsFilter = { isActive: true, dueDateFrom: from, dueDateTo: to, householdId };
  return useQuery({
    queryKey: billKeys.due(from, to),
    queryFn:  () => fetchBills(filter),
    staleTime: 60_000,
  });
}

/** Bills where next_due_date is in the past and not paid. */
export function useBillsOverdue(householdId?: string) {
  const today = new Date().toISOString().split('T')[0]!;
  return useQuery({
    queryKey: billKeys.overdue(),
    queryFn:  () => fetchBills({ isActive: true, dueDateTo: today, householdId }),
    select:   (bills) => bills.filter((b) => {
      const due = new Date(b.nextDueDate ?? b.dueDate);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      return due < now;
    }),
    staleTime: 30_000,
  });
}

/** Single bill by ID. */
export function useBill(id: string) {
  return useQuery({
    queryKey:  billKeys.detail(id),
    queryFn:   async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('bills')
        .select(`
          *,
          category:categories(id, name, icon, color, parent_id)
        `)
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('Bill not found');
      return mapBillRow(data);
    },
    enabled:   !!id,
    staleTime: 60_000,
  });
}
