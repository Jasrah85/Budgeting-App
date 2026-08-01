import { useState } from 'react';
import { ScrollView, View, Pressable, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useBills } from '@clarity/api';
import { BillCard, Text } from '@clarity/ui';
import type { BillsFilter } from '@clarity/api';

// HouseholdProvider imported in _layout — not needed here since FAB is always shown
import { ErrorState, LoadingState, ScreenState } from '../../components/feedback/ScreenState';
import { AppHeader } from '../../components/navigation/AppHeader';
import { useThemePreference } from '../../components/providers/ThemeProvider';

// ── Filter tabs ───────────────────────────────────────────────

type FilterTab = { label: string; filter: BillsFilter };

const TABS: FilterTab[] = [
  { label: 'All',     filter: { isActive: true } },
  { label: 'Shared',  filter: { isActive: true, isShared: true } },
  { label: 'Private', filter: { isActive: true, isShared: false } },
  { label: 'Archived', filter: { isActive: false } },
];

// ── Screen ────────────────────────────────────────────────────

export default function BillsScreen() {
  const router = useRouter();
  const { colors: c } = useThemePreference();

  const [activeTab, setActiveTab] = useState(0);

  const {
    data: bills = [],
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useBills(TABS[activeTab]!.filter);

  return (
    <SafeAreaView className="flex-1" edges={[]} style={{ backgroundColor: c.page }}>
      <AppHeader />

      {/* ── Filter tabs ── */}
      <View
        className="flex-row px-4 gap-1"
        style={{ backgroundColor: c.surface, borderBottomColor: c.border, borderBottomWidth: 1 }}
      >
        {TABS.map((tab, i) => (
          <Pressable
            key={tab.label}
            onPress={() => setActiveTab(i)}
            className={`py-3 px-3 border-b-2 ${
              activeTab === i ? 'border-primary-600' : 'border-transparent'
            }`}
          >
            <Text
              variant="label"
              style={{ color: activeTab === i ? c.section : c.mutedText }}
            >
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* ── List ── */}
      {isLoading ? (
        <LoadingState label="Loading bills..." />
      ) : isError ? (
        <ErrorState
          message="We could not load your bills. Check your connection and try again."
          onRetry={refetch}
        />
      ) : (
        <ScrollView
          contentContainerClassName="px-4 py-4 gap-3"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor="#1B2B4B"
            />
          }
        >
          {bills.length === 0 ? (
            <EmptyState
              tab={TABS[activeTab]!.label}
              onAdd={() => router.push('/bill/add')}
            />
          ) : (
            bills.map((bill) => (
              <BillCard
                key={bill.id}
                bill={bill}
                onPress={() => router.push(`/bill/${bill.id}`)}
              />
            ))
          )}

          {/* Bottom padding for FAB */}
          <View style={{ height: 88 }} />
        </ScrollView>
      )}

      {/* ── FAB ── Always visible; the add form handles no-household case */}
      <Pressable
        onPress={() => router.push('/bill/add')}
        className="absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary-600 items-center justify-center shadow-lg"
        style={{ elevation: 6 }}
      >
        <Text style={{ color: '#fff', fontSize: 28, lineHeight: 30 }}>+</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const EMPTY_BILLS_IMAGE = require('../../assets/illustrations/empty-bills.png') as number;

function EmptyState({ tab, onAdd }: { tab: string; onAdd?: () => void }) {
  const isEmpty = tab === 'All' || tab === 'Shared' || tab === 'Private';
  return (
    <ScreenState
      tone={tab === 'Archived' ? 'neutral' : 'accent'}
      image={isEmpty ? EMPTY_BILLS_IMAGE : undefined}
      title={tab === 'Archived' ? 'No archived bills' : 'No bills yet'}
      message={
        tab === 'Archived'
          ? 'Bills you archive will appear here.'
          : 'Add rent, utilities, subscriptions, and shared bills so nothing slips.'
      }
      actionLabel={onAdd && isEmpty ? 'Add a bill' : undefined}
      onAction={onAdd}
    />
  );
}
