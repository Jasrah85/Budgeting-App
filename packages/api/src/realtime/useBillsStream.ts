import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../client';
import { billKeys } from '../queries/bills';
import { paymentKeys } from '../queries/payments';
import { householdKeys } from '../queries/households';

/**
 * Subscribes to real-time changes for all bills and payments in a household.
 *
 * Any INSERT/UPDATE/DELETE on bills or payments for this household will
 * automatically invalidate the relevant TanStack Query caches so every
 * screen refreshes without a manual pull-to-refresh.
 *
 * The privacy model is enforced server-side (RLS) — Supabase only sends
 * change events for rows the current user is allowed to see.
 *
 * Mount this once near the root of the authenticated screen tree.
 */
export function useBillsStream(householdId: string) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!householdId) return;

    const channel = supabase
      .channel(`household:${householdId}:bills`)

      // ── Bills changes ─────────────────────────────────────
      .on(
        'postgres_changes',
        {
          event:  '*',
          schema: 'public',
          table:  'bills',
          filter: `household_id=eq.${householdId}`,
        },
        (payload) => {
          const billId = (payload.new as { id?: string } | null)?.id
                      ?? (payload.old as { id?: string } | null)?.id;

          // Invalidate list queries
          qc.invalidateQueries({ queryKey: billKeys.all() });

          // Invalidate the specific bill detail if we know the ID
          if (billId) {
            qc.invalidateQueries({ queryKey: billKeys.detail(billId) });
          }
        }
      )

      // ── Payments changes ──────────────────────────────────
      .on(
        'postgres_changes',
        {
          event:  '*',
          schema: 'public',
          table:  'payments',
        },
        (payload) => {
          const billId = (payload.new as { bill_id?: string } | null)?.bill_id
                      ?? (payload.old as { bill_id?: string } | null)?.bill_id;

          qc.invalidateQueries({ queryKey: paymentKeys.all() });
          if (billId) {
            qc.invalidateQueries({ queryKey: paymentKeys.forBill(billId) });
            qc.invalidateQueries({ queryKey: billKeys.detail(billId) });
          }
          // Overdue list may change after a payment
          qc.invalidateQueries({ queryKey: billKeys.overdue() });
        }
      )

      // ── Household member changes ───────────────────────────
      .on(
        'postgres_changes',
        {
          event:  '*',
          schema: 'public',
          table:  'household_members',
          filter: `household_id=eq.${householdId}`,
        },
        () => {
          qc.invalidateQueries({ queryKey: householdKeys.members(householdId) });
        }
      )

      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [householdId, qc]);
}
