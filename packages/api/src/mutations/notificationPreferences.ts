import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../client';
import { notificationPreferenceKeys } from '../queries/notificationPreferences';

export function useUpsertNotificationPreferences() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      billIds,
      daysBefore,
      isEnabled,
    }: {
      billIds: string[];
      daysBefore: number[];
      isEnabled: boolean;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      if (billIds.length === 0) return [];

      const rows = billIds.map((billId) => ({
        user_id: user.id,
        bill_id: billId,
        days_before: daysBefore,
        is_enabled: isEnabled,
      }));

      const { data, error } = await supabase
        .from('notification_preferences')
        .upsert(rows, { onConflict: 'user_id,bill_id' })
        .select('*');

      if (error) throw error;
      return data ?? [];
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationPreferenceKeys.all() });
    },
  });
}
