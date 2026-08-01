import { useMemo, useState } from 'react';
import { Modal, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useBills, getFutureOccurrences } from '@clarity/api';
import { Text } from '@clarity/ui';
import type { Bill } from '@clarity/api';
import { ErrorState, LoadingState, ScreenState } from '../../components/feedback/ScreenState';
import { AppHeader } from '../../components/navigation/AppHeader';
import { useThemePreference } from '../../components/providers/ThemeProvider';

// ── Types ─────────────────────────────────────────────────────

type BucketKey = 'overdue' | 'today' | 'week' | 'month' | 'later';
type ViewMode = 'list' | 'calendar';
type BucketedBill = { bill: Bill; occurrenceDate: string };

const EMPTY_UPCOMING_IMAGE = require('../../assets/illustrations/empty-upcoming.png') as number;

// ── Date helpers ───────────────────────────────────────────────

function parseISODate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
  date.setHours(0, 0, 0, 0);
  return date;
}

function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addMonths(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + amount);
  return new Date(next.getFullYear(), next.getMonth(), 1);
}

function formatDueDate(dateStr: string): string {
  return parseISODate(dateStr).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatMonth(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

// ── Bill helpers ───────────────────────────────────────────────

function getBillOccurrences(bill: Bill, count = 18): string[] {
  const currentDate = bill.nextDueDate ?? bill.dueDate;
  return Array.from(new Set([
    currentDate,
    ...getFutureOccurrences(
      {
        recurrenceType: bill.recurrenceType,
        recurrenceInterval: bill.recurrenceInterval,
        recurrenceUnit: bill.recurrenceUnit,
        recurrenceEndDate: bill.recurrenceEndDate,
      },
      currentDate,
      count,
    ),
  ]));
}

function bucketBills(bills: Bill[]): Record<BucketKey, BucketedBill[]> {
  const buckets: Record<BucketKey, BucketedBill[]> = {
    overdue: [],
    today: [],
    week: [],
    month: [],
    later: [],
  };

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const week = new Date(now);
  week.setDate(week.getDate() + 7);
  const month = new Date(now);
  month.setDate(month.getDate() + 30);

  for (const bill of bills) {
    const occurrenceDate = getBillOccurrences(bill, 2)[0];
    if (!occurrenceDate) continue;

    const date = parseISODate(occurrenceDate);
    const entry: BucketedBill = { bill, occurrenceDate };
    if (date < now) buckets.overdue.push(entry);
    else if (date.getTime() === now.getTime()) buckets.today.push(entry);
    else if (date <= week) buckets.week.push(entry);
    else if (date <= month) buckets.month.push(entry);
    else buckets.later.push(entry);
  }

  return buckets;
}

function getVisibleMonthOccurrences(bills: Bill[], visibleMonth: Date): BucketedBill[] {
  const monthStart = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
  const monthEnd = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0);
  const entries: BucketedBill[] = [];

  for (const bill of bills) {
    for (const occurrenceDate of getBillOccurrences(bill)) {
      const date = parseISODate(occurrenceDate);
      if (date >= monthStart && date <= monthEnd) {
        entries.push({ bill, occurrenceDate });
      }
    }
  }

  return entries.sort((a, b) => {
    if (a.occurrenceDate === b.occurrenceDate) return a.bill.name.localeCompare(b.bill.name);
    return a.occurrenceDate.localeCompare(b.occurrenceDate);
  });
}

// ── Screen ────────────────────────────────────────────────────

export default function UpcomingScreen() {
  const router = useRouter();
  const { colors: c } = useThemePreference();
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const {
    data: bills = [],
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useBills({ isActive: true });

  const buckets = bucketBills(bills);
  const calendarItems = useMemo(
    () => getVisibleMonthOccurrences(bills, visibleMonth),
    [bills, visibleMonth],
  );

  const sections: Array<{ key: BucketKey; label: string; accent?: string }> = [
    { key: 'overdue', label: 'Overdue', accent: '#dc2626' },
    { key: 'today', label: 'Today', accent: c.section },
    { key: 'week', label: 'This week' },
    { key: 'month', label: 'This month' },
    { key: 'later', label: 'Coming up' },
  ];

  const hasNoSchedule = sections.every((section) => buckets[section.key].length === 0);

  return (
    <SafeAreaView className="flex-1" edges={[]} style={{ backgroundColor: c.page }}>
      <AppHeader />

      {isLoading ? (
        <LoadingState label="Loading upcoming bills..." />
      ) : isError ? (
        <ErrorState
          message="We could not load upcoming bills. Check your connection and try again."
          onRetry={refetch}
        />
      ) : (
        <ScrollView
          contentContainerClassName="px-4 py-4 gap-5"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor="#1B2B4B"
            />
          }
        >
          {/* ── View toggle ── */}
          <View
            className="flex-row rounded-2xl p-1"
            style={{ backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 }}
          >
            {(['list', 'calendar'] as ViewMode[]).map((mode) => {
              const isActive = viewMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => setViewMode(mode)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  className="flex-1 rounded-xl py-2.5 items-center"
                  style={{ backgroundColor: isActive ? '#1B2B4B' : c.surface }}
                >
                  <Text variant="label" style={{ color: isActive ? '#fff' : c.text }}>
                    {mode === 'list' ? 'List' : 'Calendar'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* ── Empty state ── */}
          {hasNoSchedule && (
            <ScreenState
              tone="accent"
              image={EMPTY_UPCOMING_IMAGE}
              title="Nothing scheduled"
              message="Add recurring bills to build a forward-looking household bill calendar."
              actionLabel="Add a bill"
              onAction={() => router.push('/bill/add')}
            />
          )}

          {/* ── Calendar view ── */}
          {!hasNoSchedule && viewMode === 'calendar' && (
            <CalendarView
              visibleMonth={visibleMonth}
              items={calendarItems}
              onPreviousMonth={() => setVisibleMonth((current) => addMonths(current, -1))}
              onNextMonth={() => setVisibleMonth((current) => addMonths(current, 1))}
              onOpenBill={(billId) => router.push(`/bill/${billId}`)}
            />
          )}

          {/* ── List view ── */}
          {!hasNoSchedule && viewMode === 'list' && sections.map(({ key, label, accent }) => {
            const items = buckets[key];
            if (items.length === 0) return null;
            return (
              <View key={key} className="gap-2">
                <Text variant="h3" style={{ color: accent ?? c.text }}>
                  {label}
                </Text>
                {items.map(({ bill, occurrenceDate }) => (
                  <Pressable
                    key={`${bill.id}-${occurrenceDate}`}
                    onPress={() => router.push(`/bill/${bill.id}`)}
                    accessibilityRole="button"
                    accessibilityLabel={`${bill.name}, ${bill.amount.toFixed(2)} due ${formatDueDate(occurrenceDate)}`}
                    className="active:opacity-80"
                  >
                    <View
                      className="rounded-2xl p-4 flex-row items-center justify-between"
                      style={{ backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 }}
                    >
                      <View className="flex-1 mr-3">
                        <Text
                          variant="body"
                          style={{ color: c.text, fontWeight: '700' }}
                        >
                          {bill.name}
                        </Text>
                        <Text variant="caption" className="mt-0.5" style={{ color: c.mutedText }}>
                          {formatDueDate(occurrenceDate)}
                          {bill.isShared && ' · Shared'}
                        </Text>
                      </View>
                      <Text
                        variant="body"
                        style={{ color: accent ?? c.section, fontWeight: '700' }}
                      >
                        ${bill.amount.toFixed(2)}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            );
          })}

          <View style={{ height: 32 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

// ── CalendarView ──────────────────────────────────────────────

const DAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

function CalendarView({
  visibleMonth,
  items,
  onPreviousMonth,
  onNextMonth,
  onOpenBill,
}: {
  visibleMonth: Date;
  items: BucketedBill[];
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  onOpenBill: (billId: string) => void;
}) {
  const { colors: c, isDark } = useThemePreference();
  const [modalDate, setModalDate] = useState<string | null>(null);
  const today = toISODate(new Date());

  // Build date → bills map
  const itemsByDate = useMemo(() => {
    const map = new Map<string, BucketedBill[]>();
    for (const item of items) {
      const list = map.get(item.occurrenceDate) ?? [];
      list.push(item);
      map.set(item.occurrenceDate, list);
    }
    return map;
  }, [items]);

  // Build a flat array of date strings (or null for padding), then chunk into rows of 7.
  // Using explicit row chunks + flex:1 per cell avoids the Yoga floating-point rounding
  // issue that occurs with flex-wrap + width:"14.285...%", which drops Saturday to a new row.
  const rows = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const offset = new Date(year, month, 1).getDay(); // 0=Sun

    const flat: Array<string | null> = [];
    for (let i = 0; i < offset; i += 1) flat.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      flat.push(toISODate(new Date(year, month, day)));
    }
    while (flat.length % 7 !== 0) flat.push(null);

    const result: Array<Array<string | null>> = [];
    for (let i = 0; i < flat.length; i += 7) {
      result.push(flat.slice(i, i + 7));
    }
    return result;
  }, [visibleMonth]);

  const modalItems = modalDate ? (itemsByDate.get(modalDate) ?? []) : [];
  const modalTotal = modalItems.reduce((sum, { bill }) => sum + bill.amount, 0);

  return (
    <View>
      {/* ── Grid card ── */}
      <View
        className="rounded-2xl p-4"
        style={{ backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 }}
      >
        {/* Month nav */}
        <View className="flex-row items-center justify-between mb-4">
          <Pressable
            onPress={onPreviousMonth}
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            style={({ pressed }) => ({
              opacity: pressed ? 0.6 : 1,
              height: 40,
              width: 40,
              borderRadius: 20,
              backgroundColor: c.activeSurface,
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            <Text style={{ fontSize: 20, fontWeight: '600', color: c.text, lineHeight: 24 }}>{'‹'}</Text>
          </Pressable>
          <Text style={{ fontSize: 17, fontWeight: '700', color: c.text }}>
            {formatMonth(visibleMonth)}
          </Text>
          <Pressable
            onPress={onNextMonth}
            accessibilityRole="button"
            accessibilityLabel="Next month"
            style={({ pressed }) => ({
              opacity: pressed ? 0.6 : 1,
              height: 40,
              width: 40,
              borderRadius: 20,
              backgroundColor: c.activeSurface,
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            <Text style={{ fontSize: 20, fontWeight: '600', color: c.text, lineHeight: 24 }}>{'›'}</Text>
          </Pressable>
        </View>

        {/* Day-of-week headers */}
        <View style={{ flexDirection: 'row', marginBottom: 2 }}>
          {DAY_HEADERS.map((label) => (
            <View key={label} style={{ flex: 1, alignItems: 'center', paddingBottom: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: c.mutedText }}>{label}</Text>
            </View>
          ))}
        </View>

        {/* Calendar rows — explicit rows of 7 with flex:1 cells.
            CELL_HEIGHT is fixed on every cell (date + empty) so rows never vary in height.
            The indicator area is always reserved (22 px) so days with/without bills align. */}
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={{ flexDirection: 'row' }}>
            {row.map((date, colIndex) => {
              // Empty padding cell — must match CELL_HEIGHT exactly
              if (!date) {
                return <View key={`empty-${rowIndex}-${colIndex}`} style={{ flex: 1, height: 70 }} />;
              }

              const dayItems = itemsByDate.get(date) ?? [];
              const total = dayItems.reduce((sum, item) => sum + item.bill.amount, 0);
              const isToday = date === today;
              const hasBills = dayItems.length > 0;

              return (
                // Outer cell — same 70 px height for every date cell
                <View key={date} style={{ flex: 1, height: 70, alignItems: 'center', paddingVertical: 3 }}>
                  <Pressable
                    onPress={() => setModalDate(date)}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatDueDate(date)}, ${dayItems.length} bills due`}
                    style={({ pressed }) => ({
                      opacity: pressed ? 0.65 : 1,
                      flex: 1,
                      width: 44,
                      borderRadius: 14,
                      alignItems: 'center',
                      paddingTop: 6,
                      backgroundColor: isToday ? (isDark ? '#145c57' : '#e6fbf9') : 'transparent',
                      borderWidth: isToday ? 1.5 : 0,
                      borderColor: isToday ? '#4ECDC4' : 'transparent',
                    })}
                  >
                    {/* Date number */}
                    <Text
                      style={{
                        fontSize: 14,
                        lineHeight: 18,
                        fontWeight: isToday ? '700' : '400',
                        color: isToday ? c.section : c.text,
                      }}
                    >
                      {parseISODate(date).getDate()}
                    </Text>

                    {/* Indicator area — always 22 px tall so empty days match bill days */}
                    <View style={{ height: 22, alignItems: 'center', justifyContent: 'flex-start', marginTop: 2 }}>
                      {hasBills && (
                        <>
                          <View
                            style={{
                              height: 5,
                              width: 5,
                              borderRadius: 3,
                              backgroundColor: '#4ECDC4',
                              marginBottom: 1,
                            }}
                          />
                          <Text
                            style={{
                              fontSize: 10,
                              lineHeight: 12,
                              fontWeight: '700',
                              color: c.section,
                            }}
                          >
                            {dayItems.length > 1
                              ? `×${dayItems.length}`
                              : `$${Math.round(total)}`}
                          </Text>
                        </>
                      )}
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      {/* ── Day bills modal ── */}
      <Modal
        visible={modalDate !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setModalDate(null)}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' }}>
          {/* Backdrop tap to dismiss */}
          <Pressable
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            onPress={() => setModalDate(null)}
            accessibilityLabel="Close"
          />

          {/* Sheet */}
          <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '75%' }}>
            {/* Drag handle */}
            <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 4 }}>
              <View style={{ width: 40, height: 4, backgroundColor: c.border, borderRadius: 2 }} />
            </View>

            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 }}>
              <View>
                <Text variant="h3" style={{ color: c.text }}>
                  {modalDate ? formatDueDate(modalDate) : ''}
                </Text>
                {modalItems.length > 0 && (
                  <Text variant="caption" style={{ color: c.mutedText, marginTop: 2 }}>
                    {modalItems.length} {modalItems.length === 1 ? 'bill' : 'bills'} · ${modalTotal.toFixed(2)} total
                  </Text>
                )}
              </View>
              <Pressable
                onPress={() => setModalDate(null)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: c.activeSurface, borderRadius: 10 }}
              >
                <Text variant="label" style={{ color: c.text }}>Close</Text>
              </Pressable>
            </View>

            {/* Bill list */}
            <ScrollView
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 36 }}
              showsVerticalScrollIndicator={false}
            >
              {modalItems.length === 0 ? (
                <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                  <Text variant="body" style={{ color: c.text }}>No bills due on this date.</Text>
                </View>
              ) : (
                modalItems.map(({ bill, occurrenceDate }) => (
                  <Pressable
                    key={`${bill.id}-${occurrenceDate}`}
                    onPress={() => {
                      setModalDate(null);
                      onOpenBill(bill.id);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${bill.name}, $${bill.amount.toFixed(2)}`}
                    style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, marginBottom: 10 })}
                  >
                    <View style={{
                      backgroundColor: c.surface,
                      borderRadius: 16,
                      padding: 16,
                      borderWidth: 1,
                      borderColor: c.border,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}>
                      <View style={{ flex: 1, marginRight: 12 }}>
                        <Text variant="body" style={{ fontWeight: '600', color: c.text }}>
                          {bill.name}
                        </Text>
                        <Text variant="caption" style={{ color: c.mutedText, marginTop: 2 }}>
                          {bill.isShared ? 'Shared bill' : 'Private bill'}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text variant="body" style={{ fontWeight: '700', color: c.section }}>
                          ${bill.amount.toFixed(2)}
                        </Text>
                        {bill.currency !== 'USD' && (
                          <Text variant="caption" style={{ color: c.mutedText }}>{bill.currency}</Text>
                        )}
                      </View>
                    </View>
                  </Pressable>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
