import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { supabase } from '../client';
import { transactionKeys } from '../queries/transactions';

export const useTransactionStream = (budgetId: string) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!budgetId) return;

    const channel = supabase
      .channel(`transactions:budget:${budgetId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          filter: `budget_id=eq.${budgetId}`,
        },
        () => {
          queryClient.invalidateQueries({
            queryKey: transactionKeys.byBudget(budgetId),
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [budgetId, queryClient]);
};
