import { useQuery } from '@tanstack/react-query';
import { supabase } from '../client';
import type { NotificationPreference } from '../types/models';
import type { NotificationPrefRow } from '../types/database.types';

export const notificationPreferenceKeys = {
  all: () => ['notification-preferences'] as const,
  forBills: (billIds: string[]) => ['notification-preferences', 'bills', billIds] as const,
};

function mapNotificationPreferenceRow(row: NotificationPrefRow): NotificationPreference {
  return {
    id: row.id,
    userId: row.user_id,
    billId: row.bill_id,
    daysBefore: row.days_before,
    isEnabled: row.is_enabled,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function useNotificationPreferencesForBills(billIds: string[]) {
  const sortedBillIds = [...billIds].sort();

  return useQuery({
    queryKey: notificationPreferenceKeys.forBills(sortedBillIds),
    queryFn: async (): Promise<NotificationPreference[]> => {
      if (sortedBillIds.length === 0) return [];

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user.id)
        .in('bill_id', sortedBillIds);

      if (error) throw error;
      return (data ?? []).map(mapNotificationPreferenceRow);
    },
    enabled: sortedBillIds.length > 0,
    staleTime: 60_000,
  });
}
