import { useQuery } from '@tanstack/react-query';
import { supabase } from '../client';
import type { Account } from '../types/models';
import type { AccountRow } from '../types/database.types';

// ── Query key factory ─────────────────────────────────────────

export const accountKeys = {
  all:  ()              => ['accounts']          as const,
  mine: ()              => ['accounts', 'mine']  as const,
};

// ── Row → Model mapper ────────────────────────────────────────

export function mapAccountRow(row: AccountRow): Account {
  return {
    id:          row.id,
    userId:      row.user_id,
    householdId: row.household_id,
    name:        row.name,
    type:        row.type,
    balance:     row.balance,
    currency:    row.currency,
    isActive:    row.is_active,
    createdAt:   row.created_at,
    updatedAt:   row.updated_at,
  };
}

// ── Hook ──────────────────────────────────────────────────────

/**
 * The current user's accounts.
 * Accounts are private (RLS restricts to owner) so this returns only the
 * logged-in user's accounts regardless of household membership.
 */
export function useAccounts() {
  return useQuery({
    queryKey: accountKeys.mine(),
    queryFn:  async (): Promise<Account[]> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('name', { ascending: true });
      if (error) throw error;
      return (data ?? []).map(mapAccountRow);
    },
    staleTime: 60_000,
  });
}
