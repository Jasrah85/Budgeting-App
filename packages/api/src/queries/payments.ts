import { useQuery } from '@tanstack/react-query';
import { supabase } from '../client';
import type { Payment } from '../types/models';
import type { PaymentRow } from '../types/database.types';

// ── Extended types ────────────────────────────────────────────

export type PaymentWithBill = Payment & {
  bill: {
    id: string;
    name: string;
    logoUrl: string | null;
    currency: string;
    category?: { id: string; name: string; icon: string; color: string } | null;
  };
};

// ── Query key factory ─────────────────────────────────────────

export const paymentKeys = {
  all:     ()             => ['payments']                  as const,
  forBill: (billId: string) => ['payments', 'bill', billId] as const,
  month:   (month: string)  => ['payments', 'month', month] as const,
};

// ── Row → Model mapper ────────────────────────────────────────

export function mapPaymentRow(
  row: PaymentRow & { paid_by_profile?: { display_name: string | null; avatar_url: string | null } | null }
): Payment {
  return {
    id:          row.id,
    billId:      row.bill_id,
    paidBy:      row.paid_by,
    accountId:   row.account_id,
    amountPaid:  row.amount_paid,
    paidDate:    row.paid_date,
    dueDate:     row.due_date,
    notes:       row.notes,
    createdAt:   row.created_at,
  };
}

// ── Hooks ─────────────────────────────────────────────────────

/** All payments for a specific bill, newest first. */
export function usePaymentsForBill(billId: string) {
  return useQuery({
    queryKey: paymentKeys.forBill(billId),
    queryFn:  async (): Promise<Payment[]> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('bill_id', billId)
        .eq('paid_by', user.id)
        .order('paid_date', { ascending: false });
      if (error) throw error;
      return (data ?? []).map(mapPaymentRow);
    },
    enabled:   !!billId,
    staleTime: 30_000,
  });
}

/**
 * Recent payments with their bill name and category, across the last N months.
 * Used by the Activity / payment history screen.
 */
export function useRecentPayments(monthCount = 3) {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - (monthCount - 1), 1)
    .toISOString()
    .slice(0, 10);

  return useQuery({
    queryKey: [...paymentKeys.all(), 'recent', monthCount] as const,
    queryFn: async (): Promise<PaymentWithBill[]> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('payments')
        .select(`
          *,
          bill:bills!bill_id (
            id, name, logo_url, currency,
            category:categories!category_id (
              id, name, icon, color
            )
          )
        `)
        .eq('paid_by', user.id)
        .gte('paid_date', from)
        .order('paid_date', { ascending: false });

      if (error) throw error;

      return (data ?? []).map((row: any) => ({
        ...mapPaymentRow(row),
        bill: {
          id:       row.bill?.id ?? '',
          name:     row.bill?.name ?? 'Unknown',
          logoUrl:  row.bill?.logo_url ?? null,
          currency: row.bill?.currency ?? 'USD',
          category: row.bill?.category ?? null,
        },
      }));
    },
    staleTime: 30_000,
  });
}

/**
 * All payments in a given month (YYYY-MM).
 * Used by the monthly summary / reports screen.
 */
export function usePaymentsForMonth(month: string) {
  const from = `${month}-01`;
  // Last day of month: go to next month day 0
  const [year, mon] = month.split('-').map(Number) as [number, number];
  const lastDay = new Date(year, mon, 0).getDate();
  const to      = `${month}-${String(lastDay).padStart(2, '0')}`;

  return useQuery({
    queryKey: paymentKeys.month(month),
    queryFn:  async (): Promise<Payment[]> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('paid_by', user.id)
        .gte('paid_date', from)
        .lte('paid_date', to)
        .order('paid_date', { ascending: false });
      if (error) throw error;
      return (data ?? []).map(mapPaymentRow);
    },
    staleTime: 60_000,
  });
}
