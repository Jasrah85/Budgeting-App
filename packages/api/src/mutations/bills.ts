import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../client';
import { billKeys } from '../queries/bills';
import type { Bill, CreateBillInput, UpdateBillInput } from '../types/models';
import type { Database } from '../types/database.types';

type BillUpdate = Database['public']['Tables']['bills']['Update'];

// ── Create ────────────────────────────────────────────────────

export function useCreateBill() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateBillInput): Promise<Bill> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('bills')
        .insert({
          household_id:        input.householdId,
          created_by:          user.id,
          category_id:         input.categoryId ?? null,
          account_id:          input.accountId  ?? null,
          name:                input.name,
          amount:              input.amount,
          currency:            input.currency   ?? 'USD',
          notes:               input.notes      ?? null,
          is_shared:           input.isShared   ?? false,
          logo_url:            input.logoUrl    ?? null,
          recurrence_type:     input.recurrenceType,
          recurrence_interval: input.recurrenceInterval ?? null,
          recurrence_unit:     input.recurrenceUnit     ?? null,
          recurrence_end_date: input.recurrenceEndDate  ?? null,
          due_date:            input.dueDate,
          next_due_date:       input.dueDate,  // engine will advance this on payment
        })
        .select('*')
        .single();

      if (error) throw error;
      // Return mapped model
      return {
        id:                 data.id,
        householdId:        data.household_id,
        createdBy:          data.created_by,
        categoryId:         data.category_id,
        accountId:          data.account_id,
        name:               data.name,
        amount:             data.amount,
        currency:           data.currency,
        notes:              data.notes,
        isShared:           data.is_shared,
        logoUrl:            data.logo_url,
        recurrenceType:     data.recurrence_type,
        recurrenceInterval: data.recurrence_interval,
        recurrenceUnit:     data.recurrence_unit,
        recurrenceEndDate:  data.recurrence_end_date,
        dueDate:            data.due_date,
        nextDueDate:        data.next_due_date,
        isActive:           data.is_active,
        createdAt:          data.created_at,
        updatedAt:          data.updated_at,
      };
    },

    onSuccess: () => {
      // Invalidate all bill list queries so every screen refreshes
      qc.invalidateQueries({ queryKey: billKeys.all() });
    },
  });
}

// ── Update ────────────────────────────────────────────────────

export function useUpdateBill() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: UpdateBillInput }) => {
      const patch: BillUpdate = {};

      if (input.categoryId         !== undefined) patch['category_id']         = input.categoryId;
      if (input.accountId          !== undefined) patch['account_id']          = input.accountId;
      if (input.name               !== undefined) patch['name']                = input.name;
      if (input.amount             !== undefined) patch['amount']              = input.amount;
      if (input.currency           !== undefined) patch['currency']            = input.currency;
      if (input.notes              !== undefined) patch['notes']               = input.notes;
      if (input.isShared           !== undefined) patch['is_shared']           = input.isShared;
      if (input.logoUrl            !== undefined) patch['logo_url']            = input.logoUrl;
      if (input.recurrenceType     !== undefined) patch['recurrence_type']     = input.recurrenceType;
      if (input.recurrenceInterval !== undefined) patch['recurrence_interval'] = input.recurrenceInterval;
      if (input.recurrenceUnit     !== undefined) patch['recurrence_unit']     = input.recurrenceUnit;
      if (input.recurrenceEndDate  !== undefined) patch['recurrence_end_date'] = input.recurrenceEndDate;
      if (input.dueDate            !== undefined) patch['due_date']            = input.dueDate;
      if (input.isActive           !== undefined) patch['is_active']           = input.isActive;

      const { error } = await supabase
        .from('bills')
        .update(patch)
        .eq('id', id);

      if (error) throw error;
    },

    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: billKeys.detail(id) });
      qc.invalidateQueries({ queryKey: billKeys.all() });
    },
  });
}

// ── Archive (soft delete) ─────────────────────────────────────

export function useArchiveBill() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('bills')
        .update({ is_active: false })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: billKeys.all() });
    },
  });
}

// ── Hard delete ───────────────────────────────────────────────

export function useDeleteBill() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('bills')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: billKeys.all() });
    },
  });
}

// ── Toggle shared ─────────────────────────────────────────────

export function useToggleBillShared() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, isShared }: { id: string; isShared: boolean }) => {
      const { error } = await supabase
        .from('bills')
        .update({ is_shared: isShared })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: billKeys.detail(id) });
      qc.invalidateQueries({ queryKey: billKeys.all() });
    },
  });
}
