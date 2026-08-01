import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../client';
import { paymentKeys } from '../queries/payments';
import { billKeys } from '../queries/bills';
import { calculateNextDueDate } from '../recurrence/recurrenceEngine';
import type { RecordPaymentInput } from '../types/models';

// ── Record a payment ──────────────────────────────────────────

export function useRecordPayment() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: RecordPaymentInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // 1. Fetch the bill so we know its recurrence config
      const { data: bill, error: billErr } = await supabase
        .from('bills')
        .select('recurrence_type, recurrence_interval, recurrence_unit, recurrence_end_date')
        .eq('id', input.billId)
        .single();
      if (billErr) throw billErr;

      // 2. Insert the payment
      const { data: payment, error: payErr } = await supabase
        .from('payments')
        .insert({
          bill_id:     input.billId,
          paid_by:     user.id,
          account_id:  input.accountId  ?? null,
          amount_paid: input.amountPaid,
          paid_date:   input.paidDate   ?? new Date().toISOString().split('T')[0]!,
          due_date:    input.dueDate,
          notes:       input.notes      ?? null,
        })
        .select('*')
        .single();
      if (payErr) throw payErr;

      // 3. Advance next_due_date using the recurrence engine
      const nextResult = calculateNextDueDate(
        {
          recurrenceType:     bill.recurrence_type,
          recurrenceInterval: bill.recurrence_interval,
          recurrenceUnit:     bill.recurrence_unit,
          recurrenceEndDate:  bill.recurrence_end_date,
        },
        input.dueDate,
      );

      const { error: updateErr } = await supabase
        .from('bills')
        .update({
          next_due_date: nextResult.hasNext ? nextResult.nextDueDate : null,
          // If there's no next occurrence, archive the bill automatically
          ...(nextResult.hasNext ? {} : { is_active: false }),
        })
        .eq('id', input.billId);
      if (updateErr) throw updateErr;

      return payment;
    },

    onSuccess: (_data, { billId }) => {
      qc.invalidateQueries({ queryKey: paymentKeys.forBill(billId) });
      qc.invalidateQueries({ queryKey: paymentKeys.all() });
      qc.invalidateQueries({ queryKey: billKeys.detail(billId) });
      qc.invalidateQueries({ queryKey: billKeys.all() });
    },
  });
}

// ── Delete a payment ──────────────────────────────────────────

export function useDeletePayment() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ paymentId, billId }: { paymentId: string; billId: string }) => {
      const { error } = await supabase
        .from('payments')
        .delete()
        .eq('id', paymentId);
      if (error) throw error;
      return { billId };
    },

    onSuccess: (_data, { billId }) => {
      qc.invalidateQueries({ queryKey: paymentKeys.forBill(billId) });
      qc.invalidateQueries({ queryKey: paymentKeys.all() });
      qc.invalidateQueries({ queryKey: billKeys.detail(billId) });
    },
  });
}
