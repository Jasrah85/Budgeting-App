import { ScrollView, View, Pressable, Image } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useBills, usePaymentsForMonth } from '@clarity/api';
import { BillCard, Text } from '@clarity/ui';
import type { Bill } from '@clarity/api';

import { useAuth }             from '../../components/providers/AuthProvider';
import { useHouseholdContext } from '../../components/providers/HouseholdProvider';
import { ErrorState, LoadingState, ScreenState } from '../../components/feedback/ScreenState';
import { useThemePreference } from '../../components/providers/ThemeProvider';

// ── Helpers ───────────────────────────────────────────────────

function isOverdue(bill: Bill): boolean {
  const due = new Date((bill.nextDueDate ?? bill.dueDate) + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
}

function isDueSoon(bill: Bill): boolean {
  const due = new Date((bill.nextDueDate ?? bill.dueDate) + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const week = new Date(today);
  week.setDate(week.getDate() + 7);
  return due >= today && due <= week;
}

// ── Screen ────────────────────────────────────────────────────

const LOGO = require('../../assets/icon.png') as number;

export default function DashboardScreen() {
  const router   = useRouter();
  const insets   = useSafeAreaInsets();
  const { colors: c, isDark } = useThemePreference();
  const { session }    = useAuth();
  const { activeHousehold: household, activeHouseholdId, members, isLoading: householdLoading } = useHouseholdContext();

  const {
    data: bills = [],
    isLoading: billsLoading,
    isError: billsError,
    refetch,
  } = useBills({ isActive: true, householdId: activeHouseholdId ?? undefined });

  const overdue  = bills.filter(isOverdue);
  const dueSoon  = bills.filter((b) => !isOverdue(b) && isDueSoon(b));

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const { data: monthPayments = [] } = usePaymentsForMonth(currentMonth);

  // Greeting
  const userId     = session?.user.id;
  const me         = members.find((m) => m.userId === userId);
  const firstName  = me?.profile?.displayName?.split(' ')[0]
                   ?? session?.user.email?.split('@')[0]
                   ?? 'there';

  const isLoading = householdLoading || billsLoading;

  return (
    <SafeAreaView className="flex-1" edges={[]} style={{ backgroundColor: c.page }}>
      {/* ── Header ── */}
      <View
        className="bg-primary-600 px-5 pb-6"
        style={{ paddingTop: insets.top + 10 }}
      >
        {/* Brand mark */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <Image
            source={LOGO}
            style={{ width: 26, height: 26, borderRadius: 7, marginRight: 8 }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
          <Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, fontWeight: '700', letterSpacing: 0.5 }}>
            NextDollar
          </Text>
        </View>
        {/* Greeting */}
        <Text variant="caption" style={{ color: '#a1e5e1' }}>
          {household?.name ?? 'Your Household'}
        </Text>
        <Text variant="h2" style={{ color: '#ffffff', marginTop: 2 }}>
          Hey, {firstName}
        </Text>
      </View>

      {isLoading ? (
        <LoadingState label="Loading your bills..." />
      ) : billsError ? (
        <ErrorState
          message="We could not load your dashboard. Check your Supabase setup and try again."
          onRetry={refetch}
        />
      ) : (
        <ScrollView
          contentContainerClassName="px-4 py-5 gap-6"
          showsVerticalScrollIndicator={false}
        >
          {/* ── No household prompt ── */}
          {!household && activeHouseholdId === null && (
            <View
              className="rounded-2xl p-4"
              style={{ backgroundColor: isDark ? '#145c57' : '#edfafa', borderColor: isDark ? '#1f7a73' : '#a1e5e1', borderWidth: 1 }}
            >
              <Text variant="h3" className="mb-1" style={{ color: isDark ? '#f9fafb' : '#1B2B4B' }}>
                Set up your household
              </Text>
              <Text variant="body" className="mb-3" style={{ color: isDark ? '#d1d5db' : '#374151' }}>
                Create a household to start tracking bills and optionally invite a partner.
              </Text>
              <Pressable
                onPress={() => router.push('/settings')}
                className="bg-primary-600 rounded-xl py-2.5 items-center"
              >
                <Text variant="label" style={{ color: '#fff' }}>Go to Settings</Text>
              </Pressable>
            </View>
          )}

          {/* ── Overdue ── */}
          {overdue.length > 0 && (
            <Section
              title={`Overdue - ${overdue.length}`}
              titleStyle="text-red-500"
              onSeeAll={() => router.push('/(tabs)/bills')}
            >
              {overdue.slice(0, 3).map((b) => (
                <BillCard
                  key={b.id}
                  bill={b}
                  onPress={() => router.push(`/bill/${b.id}`)}
                />
              ))}
            </Section>
          )}

          {/* ── Due this week ── */}
          {dueSoon.length > 0 && (
            <Section
              title="Due this week"
              onSeeAll={dueSoon.length > 3 ? () => router.push('/(tabs)/upcoming') : undefined}
            >
              {dueSoon.slice(0, 3).map((b) => (
                <BillCard
                  key={b.id}
                  bill={b}
                  onPress={() => router.push(`/bill/${b.id}`)}
                />
              ))}
            </Section>
          )}

          {/* ── Empty state ── */}
          {overdue.length === 0 && dueSoon.length === 0 && household && (
            <ScreenState
              tone={bills.length === 0 ? 'accent' : 'neutral'}
              compact
              iconName={bills.length === 0 ? undefined : 'checkmark'}
              title={bills.length === 0 ? 'Add your first bill' : 'All caught up'}
              message={
                bills.length === 0
                  ? 'Track rent, subscriptions, utilities, and shared household bills in one place.'
                  : 'No overdue or upcoming bills this week.'
              }
              actionLabel={bills.length === 0 ? 'Add a bill' : undefined}
              onAction={bills.length === 0 ? () => router.push('/bill/add') : undefined}
            />
          )}

          {/* ── Monthly summary ── */}
          {bills.length > 0 && (
            <MonthlySummary bills={bills} paidThisMonth={monthPayments.reduce((s, p) => s + p.amountPaid, 0)} />
          )}
        </ScrollView>
      )}

      {/* ── FAB ── */}
      {activeHouseholdId && (
        <Pressable
          onPress={() => router.push('/bill/add')}
          className="absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary-600 items-center justify-center shadow-lg"
          style={{ elevation: 6 }}
        >
          <Text style={{ color: '#fff', fontSize: 28, lineHeight: 30 }}>+</Text>
        </Pressable>
      )}
    </SafeAreaView>
  );
}

// ── Sub-components ────────────────────────────────────────────

function Section({
  title,
  titleStyle = 'text-gray-800',
  onSeeAll,
  children,
}: {
  title: string;
  titleStyle?: string;
  onSeeAll?: () => void;
  children: React.ReactNode;
}) {
  const { colors: c } = useThemePreference();
  const titleColor = titleStyle === 'text-red-500' ? '#ef4444' : c.text;

  return (
    <View className="gap-3">
      <View className="flex-row justify-between items-center">
        <Text variant="h3" style={{ color: titleColor }}>{title}</Text>
        {onSeeAll && (
          <Pressable onPress={onSeeAll}>
            <Text variant="caption" style={{ color: c.accent, fontWeight: '700' }}>See all</Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

function MonthlySummary({ bills, paidThisMonth }: { bills: Bill[]; paidThisMonth: number }) {
  const { colors: c } = useThemePreference();
  const now   = new Date();
  const month = now.toLocaleString('default', { month: 'long' });
  const year  = now.getFullYear();
  const monthStr = `${year}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const thisMonth = bills.filter((b) => {
    const due = b.nextDueDate ?? b.dueDate;
    return due.startsWith(monthStr);
  });

  const total = thisMonth.reduce((s, b) => s + b.amount, 0);

  if (thisMonth.length === 0) return null;

  return (
    <View
      className="rounded-2xl p-4 gap-2"
      style={{ backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 }}
    >
      <Text variant="h3" style={{ color: c.text, fontWeight: '700' }}>{month} {year}</Text>
      <View className="flex-row justify-between mt-1">
        <Stat label="Bills due" value={String(thisMonth.length)} />
        <Stat label="Total due" value={`$${total.toFixed(2)}`} />
        <Stat label="Paid" value={`$${paidThisMonth.toFixed(2)}`} accent />
      </View>
    </View>
  );
}

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  const { colors: c } = useThemePreference();

  return (
    <View className="items-center">
      <Text
        variant="h2"
        style={{ color: accent ? '#4ECDC4' : c.section }}
      >
        {value}
      </Text>
      <Text variant="caption" style={{ color: c.text, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}
