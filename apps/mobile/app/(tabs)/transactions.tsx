import { useMemo, useState } from 'react';
import { ScrollView, View, Image, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useRecentPayments } from '@clarity/api';
import type { PaymentWithBill } from '@clarity/api';
import { Text } from '@clarity/ui';

import { AppHeader } from '../../components/navigation/AppHeader';
import { ErrorState, LoadingState } from '../../components/feedback/ScreenState';
import { useThemePreference } from '../../components/providers/ThemeProvider';

// ── Helpers ───────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function monthLabel(yyyyMm: string): string {
  const [year, month] = yyyyMm.split('-').map(Number) as [number, number];
  const now = new Date();
  const isCurrentYear = year === now.getFullYear();
  const label = new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long' });
  return isCurrentYear ? label : `${label} ${year}`;
}

function toYearMonth(dateStr: string): string {
  return dateStr.slice(0, 7);
}

// ── Payment row ───────────────────────────────────────────────

function PaymentRow({ payment }: { payment: PaymentWithBill }) {
  const { colors: c, isDark } = useThemePreference();
  const { bill } = payment;
  const [logoFailed, setLogoFailed] = useState(false);
  const showLogo = !!bill.logoUrl && !logoFailed;
  const fallbackInitial = bill.name.trim().charAt(0).toUpperCase() || '?';
  const categoryColor = bill.category?.color;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        backgroundColor: c.surface,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
      }}
    >
      {/* Logo / avatar */}
      <View style={{ marginRight: 12 }}>
        {showLogo ? (
          <Image
            source={{ uri: bill.logoUrl! }}
            style={{ width: 40, height: 40, borderRadius: 10 }}
            resizeMode="contain"
            onError={() => setLogoFailed(true)}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              backgroundColor: categoryColor ? categoryColor + '20' : isDark ? '#1f2937' : '#f3f4f6',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: '700', color: c.section }}>
              {fallbackInitial}
            </Text>
          </View>
        )}
      </View>

      {/* Bill name + date */}
      <View style={{ flex: 1 }}>
        <Text variant="label" style={{ color: c.text, marginBottom: 2 }}>
          {bill.name}
        </Text>
        <Text variant="caption" style={{ color: c.mutedText }}>
          {bill.category?.name ?? 'Uncategorized'} · {formatDate(payment.paidDate)}
        </Text>
      </View>

      {/* Amount */}
      <Text variant="body" style={{ fontWeight: '600', color: c.section }}>
        {bill.currency} {payment.amountPaid.toFixed(2)}
      </Text>
    </View>
  );
}

// ── Month section ─────────────────────────────────────────────

function MonthSection({
  month,
  payments,
}: {
  month: string;
  payments: PaymentWithBill[];
}) {
  const { colors: c } = useThemePreference();
  const total = payments.reduce((sum, p) => sum + p.amountPaid, 0);
  const currency = payments[0]?.bill.currency ?? 'USD';

  return (
    <View style={{ marginBottom: 8 }}>
      {/* Section header */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingTop: 20,
          paddingBottom: 8,
        }}
      >
        <Text variant="label" style={{ color: c.text, fontWeight: '700' }}>
          {monthLabel(month)}
        </Text>
        <Text variant="caption" style={{ color: c.mutedText }}>
          {currency} {total.toFixed(2)} paid
        </Text>
      </View>

      {/* Payment rows */}
      <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
        {payments.map((p) => (
          <PaymentRow key={p.id} payment={p} />
        ))}
      </View>
    </View>
  );
}

// ── Month selector ────────────────────────────────────────────

const MONTH_OPTIONS = [
  { label: '3 months', value: 3 },
  { label: '6 months', value: 6 },
  { label: '12 months', value: 12 },
];

// ── Screen ────────────────────────────────────────────────────

export default function ActivityScreen() {
  const { colors: c } = useThemePreference();
  const [monthCount, setMonthCount] = useState(3);
  const { data: payments = [], isLoading, isError, refetch } = useRecentPayments(monthCount);

  const grouped = useMemo(() => {
    const map = new Map<string, PaymentWithBill[]>();
    for (const p of payments) {
      const key = toYearMonth(p.paidDate);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return Array.from(map.entries());
  }, [payments]);

  const totalPaid = payments.reduce((sum, p) => sum + p.amountPaid, 0);
  const currency = payments[0]?.bill.currency ?? 'USD';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.page }} edges={[]}>
      <AppHeader />

      {isLoading ? (
        <LoadingState label="Loading activity…" />
      ) : isError ? (
        <ErrorState message="Couldn't load activity." onRetry={refetch} />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>

          {/* Summary card */}
          <View
            style={{
              margin: 16,
              backgroundColor: c.surface,
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: c.border,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View>
              <Text variant="caption" style={{ color: c.mutedText, marginBottom: 4 }}>
                Total paid
              </Text>
              <Text style={{ fontSize: 22, fontWeight: '800', color: c.section }}>
                {currency} {totalPaid.toFixed(2)}
              </Text>
            </View>

            {/* Range toggle */}
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {MONTH_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.value}
                  onPress={() => setMonthCount(opt.value)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 20,
                    backgroundColor: monthCount === opt.value ? '#1B2B4B' : c.activeSurface,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '600',
                      color: monthCount === opt.value ? '#ffffff' : c.text,
                    }}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Monthly groups */}
          {grouped.length === 0 ? (
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 40, marginBottom: 12 }}>📭</Text>
              <Text variant="h3" style={{ color: c.text, marginBottom: 6 }}>
                No payments yet
              </Text>
              <Text variant="body" style={{ color: c.mutedText, textAlign: 'center', paddingHorizontal: 40 }}>
                Payments you record on your bills will appear here.
              </Text>
            </View>
          ) : (
            grouped.map(([month, monthPayments]) => (
              <MonthSection key={month} month={month} payments={monthPayments} />
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
