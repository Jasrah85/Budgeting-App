import { useEffect, useState } from 'react';
import { View, Pressable, Image, useColorScheme } from 'react-native';
import { Card } from '../Card/Card';
import { Text } from '../Text/Text';
import type { Bill } from '@clarity/api';

type Props = {
  bill: Bill;
  onPress?: () => void;
  /** Whether a payment has been recorded for this bill's current cycle. */
  isPaid?: boolean;
};

/** Formats a YYYY-MM-DD date string to "May 15" style. */
function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/** Returns true if the given date string is in the past. */
function isOverdue(dateStr: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(dateStr + 'T00:00:00') < today;
}

export function BillCard({ bill, onPress, isPaid = false }: Props) {
  const isDark = useColorScheme() === 'dark';
  const dueDate   = bill.nextDueDate ?? bill.dueDate;
  const overdue   = !isPaid && isOverdue(dueDate);
  const isOneTime = bill.recurrenceType === 'one_time';
  const [logoFailed, setLogoFailed] = useState(false);
  const showLogo = !!bill.logoUrl && !logoFailed;
  const fallbackInitial = bill.name.trim().charAt(0).toUpperCase() || '?';
  const textColor = isDark ? '#f9fafb' : '#111827';
  const mutedTextColor = isDark ? '#d1d5db' : '#374151';
  const primaryTextColor = isDark ? '#71d8d1' : '#1B2B4B';
  const borderColor = isDark ? '#334155' : '#f3f4f6';

  useEffect(() => {
    setLogoFailed(false);
  }, [bill.logoUrl]);

  return (
    <Pressable onPress={onPress} className="active:opacity-80">
      <Card>
        <View className="flex-row items-start justify-between">
          {/* Left: logo/icon + name + recurrence label */}
          <View className="flex-row items-center flex-1 mr-3">
            {/* Logo or text avatar */}
            <View style={{ marginRight: 12 }}>
              {showLogo ? (
                <Image
                  source={{ uri: bill.logoUrl ?? undefined }}
                  style={{ width: 44, height: 44, borderRadius: 12 }}
                  resizeMode="contain"
                  onError={() => setLogoFailed(true)}
                  accessibilityIgnoresInvertColors
                />
              ) : (
                <View style={{
                  width: 44, height: 44, borderRadius: 12,
                  backgroundColor: bill.category?.color
                    ? bill.category.color + '20'
                    : isDark ? '#1f2937' : '#f3f4f6',
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <Text style={{ display: 'none' }}>
                    {bill.category?.icon ?? '📋'}
                  </Text>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: primaryTextColor }}>
                    {fallbackInitial}
                  </Text>
                </View>
              )}
            </View>

            <View style={{ flex: 1 }}>
              <Text variant="h3" className="mb-0.5" style={{ color: textColor }}>
                {bill.name}
              </Text>
              <Text variant="caption" className="capitalize" style={{ color: mutedTextColor }}>
                {isOneTime ? 'One-time' : bill.recurrenceType.replace('_', '-')}
              </Text>
            </View>
          </View>

          {/* Right: amount + paid/overdue badge */}
          <View className="items-end">
            <Text variant="body" className="font-semibold" style={{ color: primaryTextColor }}>
              {bill.currency} {bill.amount.toFixed(2)}
            </Text>
            {isPaid ? (
              <View className="mt-1 px-2 py-0.5 rounded-full bg-[#4ECDC422]">
                <Text variant="caption" className="text-[#3ab8b0] font-medium">Paid</Text>
              </View>
            ) : overdue ? (
              <View
                className="mt-1 px-2 py-0.5 rounded-full"
                style={{ backgroundColor: isDark ? '#7f1d1d' : '#fef2f2' }}
              >
                <Text variant="caption" style={{ color: isDark ? '#fecaca' : '#ef4444', fontWeight: '500' }}>Overdue</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Bottom row: due date + shared indicator */}
        <View
          className="flex-row items-center justify-between mt-3 pt-3"
          style={{ borderTopWidth: 1, borderTopColor: borderColor }}
        >
          <Text
            variant="caption"
            style={{ color: overdue && !isPaid ? (isDark ? '#fca5a5' : '#ef4444') : mutedTextColor }}
          >
            Due {formatDate(dueDate)}
          </Text>

          {bill.isShared && (
            <View className="flex-row items-center gap-1">
              <View className="w-1.5 h-1.5 rounded-full bg-accent-400" />
              <Text variant="caption" style={{ color: isDark ? '#71d8d1' : '#3ab8b0', fontWeight: '500' }}>Shared</Text>
            </View>
          )}
        </View>
      </Card>
    </Pressable>
  );
}
