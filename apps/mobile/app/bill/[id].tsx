import { useMemo, useState } from 'react';
import {
  ScrollView, View, Pressable, Alert,
  Modal, TextInput, KeyboardAvoidingView, Platform,
  type TextStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  useBill,
  usePaymentsForBill,
  useRecordPayment,
  useArchiveBill,
  useDeleteBill,
  useToggleBillShared,
} from '@clarity/api';
import { CategoryBadge, Text } from '@clarity/ui';
import { ErrorState, LoadingState, ScreenState } from '../../components/feedback/ScreenState';
import { useThemePreference } from '../../components/providers/ThemeProvider';

// ── Helpers ───────────────────────────────────────────────────

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });
}

function formatShortDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short', day: 'numeric',
  });
}

function recurrenceLabel(bill: {
  recurrenceType: string;
  recurrenceInterval: number | null;
  recurrenceUnit: string | null;
}): string {
  const map: Record<string, string> = {
    one_time:   'One-time',
    daily:      'Daily',
    weekly:     'Every week',
    bi_weekly:  'Every 2 weeks',
    monthly:    'Every month',
    quarterly:  'Every 3 months',
    yearly:     'Every year',
  };
  if (bill.recurrenceType === 'custom' && bill.recurrenceInterval && bill.recurrenceUnit) {
    return `Every ${bill.recurrenceInterval} ${bill.recurrenceUnit}`;
  }
  return map[bill.recurrenceType] ?? bill.recurrenceType;
}

function todayISO(): string {
  return toISODate(new Date());
}

function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseISODate(value);
  return !!date && toISODate(date) === value;
}

function parseISODate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
    return null;
  }
  date.setHours(0, 0, 0, 0);
  return date;
}

function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

// ── Screen ────────────────────────────────────────────────────

export default function BillDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: c, isDark } = useThemePreference();

  const {
    data: bill,
    isLoading: billLoading,
    isError: billError,
    refetch: refetchBill,
  } = useBill(id);
  const {
    data: payments,
    isLoading: paymentsLoading,
    isError: paymentsError,
    refetch: refetchPayments,
  } = usePaymentsForBill(id);

  const recordPayment   = useRecordPayment();
  const archiveBill     = useArchiveBill();
  const deleteBill      = useDeleteBill();
  const toggleShared    = useToggleBillShared();

  // Mark-as-paid sheet state
  const [paySheetOpen, setPaySheetOpen] = useState(false);
  const [payAmount, setPayAmount]       = useState('');
  const [payDate, setPayDate]           = useState(todayISO());
  const [payNotes, setPayNotes]         = useState('');
  const [payErrors, setPayErrors]       = useState<{ amount?: string; date?: string }>({});

  const isLoading = billLoading || paymentsLoading;

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: c.page }} edges={['top']}>
        <LoadingState label="Loading bill details..." />
      </SafeAreaView>
    );
  }

  if (billError || paymentsError) {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: c.page }} edges={['top']}>
        <ErrorState
          message="We could not load this bill. Check your connection and try again."
          onRetry={() => {
            refetchBill();
            refetchPayments();
          }}
        />
      </SafeAreaView>
    );
  }

  if (!bill) {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: c.page }} edges={['top']}>
        <ScreenState
          title="Bill not found"
          message="This bill may have been deleted or you may not have access to it."
          actionLabel="Back to bills"
          onAction={() => router.replace('/(tabs)/bills')}
        />
      </SafeAreaView>
    );
  }

  const dueDate = bill.nextDueDate ?? bill.dueDate;
  const isOverdue = new Date(dueDate + 'T00:00:00') < new Date(new Date().toDateString());

  const handleMarkPaid = async () => {
    const amount = Number(payAmount.trim());
    const nextErrors: { amount?: string; date?: string } = {};
    if (isNaN(amount) || amount <= 0) nextErrors.amount = 'Enter an amount greater than 0.';
    if (!isValidISODate(payDate)) nextErrors.date = `Use YYYY-MM-DD, like ${todayISO()}.`;

    if (Object.keys(nextErrors).length > 0) {
      setPayErrors(nextErrors);
      return;
    }

    try {
      await recordPayment.mutateAsync({
        billId:     bill.id,
        amountPaid: amount,
        paidDate:   payDate,
        dueDate,
        notes:      payNotes.trim() || null,
      });
      setPaySheetOpen(false);
      setPayAmount('');
      setPayDate(todayISO());
      setPayNotes('');
      setPayErrors({});
      Alert.alert('Payment recorded', `${bill.name} was marked as paid.`);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const handleArchive = () => {
    Alert.alert(
      bill.isActive ? 'Archive bill' : 'Restore bill',
      bill.isActive
        ? 'This bill will be hidden from your active lists.'
        : 'This bill will be restored to your active lists.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: bill.isActive ? 'Archive' : 'Restore',
          style: 'destructive',
          onPress: async () => {
            try {
              await archiveBill.mutateAsync(bill.id);
              router.back();
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete bill',
      'This will permanently delete the bill and all its payment history.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteBill.mutateAsync(bill.id);
              router.back();
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: c.page }} edges={['top']}>
      {/* ── Header ── */}
      <View className="bg-primary-600 px-5 pt-4 pb-5">
        <View className="flex-row items-center mb-3">
          <Pressable onPress={() => router.back()} className="mr-3">
            <Text style={{ color: '#a1e5e1', fontSize: 16 }}>Back</Text>
          </Pressable>
          <Text variant="caption" style={{ color: '#a1e5e1' }}>Bill Details</Text>
        </View>
        <Text variant="h2" style={{ color: '#fff' }}>{bill.name}</Text>
        <Text style={{ color: '#fff', fontSize: 28, fontWeight: '700', marginTop: 4 }}>
          ${bill.amount.toFixed(2)}
        </Text>
        <Text variant="caption" style={{ color: '#a1e5e1', marginTop: 2 }}>
          {bill.currency}
        </Text>
      </View>

      <ScrollView contentContainerClassName="px-4 py-5 gap-5" showsVerticalScrollIndicator={false}>

        {/* ── Due date + status ── */}
        <InfoCard>
          <InfoRow
            label="Due date"
            value={formatDate(dueDate)}
            valueStyle={isOverdue ? { color: '#ef4444' } : {}}
          />
          <InfoRow label="Recurrence" value={recurrenceLabel(bill)} />
          {bill.recurrenceEndDate && (
            <InfoRow label="Ends" value={formatDate(bill.recurrenceEndDate)} />
          )}
          {bill.category && (
            <View className="flex-row items-center justify-between">
              <Text variant="caption" style={{ color: c.mutedText }}>Category</Text>
              <CategoryBadge
                name={bill.category.name}
                color={bill.category.color}
                icon={bill.category.icon}
              />
            </View>
          )}
          {bill.notes && <InfoRow label="Notes" value={bill.notes} />}
        </InfoCard>

        {/* ── Shared indicator ── */}
        <View
          className="flex-row items-center justify-between rounded-2xl px-4 py-3"
          style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}
        >
          <View>
            <Text variant="body" style={{ color: c.text, fontWeight: '600' }}>Visible to partner</Text>
            <Text variant="caption" style={{ color: c.mutedText }}>
              {bill.isShared
                ? 'Your partner can see this bill'
                : 'Only you can see this bill'}
            </Text>
          </View>
          <Pressable
            onPress={() => toggleShared.mutate({ id: bill.id, isShared: !bill.isShared })}
            className={`w-12 h-6 rounded-full ${bill.isShared ? 'bg-accent-400' : 'bg-gray-200'}`}
            style={{ justifyContent: 'center', paddingHorizontal: 2 }}
          >
            <View
              className="w-5 h-5 rounded-full bg-white shadow"
              style={{
                alignSelf: bill.isShared ? 'flex-end' : 'flex-start',
              }}
            />
          </Pressable>
        </View>

        {/* ── Mark as paid CTA ── */}
        {bill.isActive && (
          <Pressable
            onPress={() => {
              setPayAmount(String(bill.amount));
              setPayDate(todayISO());
              setPayErrors({});
              setPaySheetOpen(true);
            }}
            className="bg-primary-600 rounded-2xl py-4 items-center"
          >
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>
              Mark as Paid
            </Text>
          </Pressable>
        )}

        {/* ── Payment history ── */}
        {payments && payments.length > 0 ? (
          <View className="gap-2">
            <Text variant="h3" style={{ color: c.text }}>Payment history</Text>
            {payments.map((p) => (
              <View
                key={p.id}
                className="rounded-xl px-4 py-3 flex-row items-center justify-between"
                style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}
              >
                <View>
                  <Text variant="body" style={{ color: c.text, fontWeight: '600' }}>
                    ${p.amountPaid.toFixed(2)}
                  </Text>
                  <Text variant="caption" style={{ color: c.mutedText }}>
                    Paid {formatDate(p.paidDate)} - for {formatDate(p.dueDate)}
                  </Text>
                  {p.notes && (
                    <Text variant="caption" style={{ color: c.mutedText, marginTop: 2 }}>{p.notes}</Text>
                  )}
                </View>
                <View className="px-2 py-0.5 rounded-full bg-accent-100">
                  <Text variant="caption" className="text-accent-600">Paid</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <ScreenState
            compact
            title="No payments yet"
            message="Payments you record for this bill will appear here."
          />
        )}

        {/* ── Danger zone ── */}
        <View className="gap-2 pt-2">
          <Pressable
            onPress={() => router.push(`/bill/add?id=${bill.id}`)}
            className="rounded-xl py-3 items-center"
            style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}
          >
            <Text variant="label" style={{ color: c.text }}>Edit bill</Text>
          </Pressable>
          <Pressable
            onPress={handleArchive}
            className="rounded-xl py-3 items-center"
            style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}
          >
            <Text variant="label" style={{ color: c.text }}>
              {bill.isActive ? 'Archive bill' : 'Restore bill'}
            </Text>
          </Pressable>
          <Pressable
            onPress={handleDelete}
            className="rounded-xl py-3 items-center"
            style={{
              backgroundColor: isDark ? '#7f1d1d' : '#fef2f2',
              borderWidth: 1,
              borderColor: isDark ? '#991b1b' : '#fecaca',
            }}
          >
            <Text variant="label" style={{ color: isDark ? '#fee2e2' : '#b91c1c' }}>
              Delete bill
            </Text>
          </Pressable>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* ── Mark-as-paid modal ── */}
      <Modal
        visible={paySheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setPaySheetOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/40">
          <Pressable
            className="flex-1"
            onPress={() => {
              if (!recordPayment.isPending) setPaySheetOpen(false);
            }}
          />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View
              className="rounded-t-3xl px-5 pt-5 pb-8"
              style={{ maxHeight: '92%', backgroundColor: c.surface }}
            >
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerClassName="gap-4"
              >
                <View className="flex-row items-start justify-between gap-4">
                  <View className="flex-1">
                    <Text variant="h3" style={{ color: c.section }}>Mark as Paid</Text>
                    <Text variant="body" style={{ color: c.mutedText, marginTop: 4 }}>
                      {bill.name} - due {formatDate(dueDate)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setPaySheetOpen(false)}
                    disabled={recordPayment.isPending}
                    className="px-3 py-2 rounded-xl"
                    style={{ backgroundColor: c.activeSurface }}
                  >
                    <Text variant="label" style={{ color: c.text }}>Close</Text>
                  </Pressable>
                </View>

                <View className="gap-2">
                  <View className="flex-row items-center justify-between">
                    <Text variant="caption" style={{ color: c.mutedText }}>Amount paid</Text>
                    <Pressable
                      onPress={() => {
                        setPayAmount(bill.amount.toFixed(2));
                        setPayErrors((current) => ({ ...current, amount: undefined }));
                      }}
                    >
                      <Text variant="caption" className="text-accent-600 font-semibold">
                        Use full amount
                      </Text>
                    </Pressable>
                  </View>
                  <View
                    className="flex-row items-center rounded-xl overflow-hidden"
                    style={{
                      backgroundColor: c.surface,
                      borderWidth: 1,
                      borderColor: payErrors.amount ? '#f87171' : c.border,
                    }}
                  >
                    <View
                      className="px-3 py-3"
                      style={{ backgroundColor: c.activeSurface, borderRightWidth: 1, borderRightColor: c.border }}
                    >
                      <Text variant="body" style={{ color: c.mutedText }}>$</Text>
                    </View>
                    <TextInput
                      value={payAmount}
                      onChangeText={(value) => {
                        setPayAmount(value);
                        setPayErrors((current) => ({ ...current, amount: undefined }));
                      }}
                      keyboardType="decimal-pad"
                      placeholder={`${bill.amount.toFixed(2)}`}
                      placeholderTextColor={c.mutedText}
                      className="flex-1 px-3 py-3 text-base"
                      style={{ color: c.text }}
                    />
                  </View>
                  {!!payErrors.amount && (
                    <Text variant="caption" className="text-red-500">{payErrors.amount}</Text>
                  )}
                </View>

                <PaymentDatePicker
                  dueDate={dueDate}
                  selectedDate={payDate}
                  error={payErrors.date}
                  onChange={(value) => {
                    setPayDate(value);
                    setPayErrors((current) => ({ ...current, date: undefined }));
                  }}
                />

                <View className="gap-1">
                  <Text variant="caption" style={{ color: c.mutedText }}>Notes (optional)</Text>
                  <TextInput
                    value={payNotes}
                    onChangeText={setPayNotes}
                    placeholder="e.g. paid via bank transfer"
                    placeholderTextColor={c.mutedText}
                    className="rounded-xl px-4 py-3 text-base"
                    style={{
                      color: c.text,
                      backgroundColor: c.surface,
                      borderWidth: 1,
                      borderColor: c.border,
                    }}
                    returnKeyType="done"
                  />
                </View>

                <View
                  className="rounded-2xl px-4 py-3"
                  style={{ backgroundColor: c.activeSurface, borderWidth: 1, borderColor: c.border }}
                >
                  <Text variant="caption" style={{ color: c.mutedText }}>This will record</Text>
                  <Text variant="body" style={{ color: c.text, fontWeight: '700', marginTop: 2 }}>
                    ${Number(payAmount || 0).toFixed(2)} paid on {formatDate(payDate)}
                  </Text>
                </View>

                <Pressable
                  onPress={handleMarkPaid}
                  disabled={recordPayment.isPending}
                  className={`bg-primary-600 rounded-xl py-4 items-center ${
                    recordPayment.isPending ? 'opacity-60' : ''
                  }`}
                >
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>
                    {recordPayment.isPending ? 'Saving...' : 'Confirm Payment'}
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ── Sub-components ────────────────────────────────────────────

function PaymentDatePicker({
  dueDate,
  selectedDate,
  error,
  onChange,
}: {
  dueDate: string;
  selectedDate: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const { colors: c, isDark } = useThemePreference();
  const initialMonth = parseISODate(selectedDate) ?? parseISODate(dueDate) ?? new Date();
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(initialMonth.getFullYear(), initialMonth.getMonth(), 1),
  );

  const quickDates = useMemo(() => {
    const today = new Date();
    return [
      { label: 'Today', value: toISODate(today) },
      { label: 'Yesterday', value: toISODate(addDays(today, -1)) },
      { label: 'Due date', value: dueDate },
    ];
  }, [dueDate]);

  // Explicit row chunks + flex:1 per cell avoids the Yoga floating-point
  // rounding issue with flex-wrap + width:"14.285...%" that drops Saturday
  // to a new row. Mirrors the calendar in app/(tabs)/upcoming.tsx.
  const weeks = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const offset = new Date(year, month, 1).getDay();
    const items: Array<number | null> = [];

    for (let i = 0; i < offset; i += 1) items.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) items.push(day);
    while (items.length % 7 !== 0) items.push(null);

    const rows: Array<Array<number | null>> = [];
    for (let i = 0; i < items.length; i += 7) {
      rows.push(items.slice(i, i + 7));
    }
    return rows;
  }, [visibleMonth]);

  const monthLabel = visibleMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const selectDate = (value: string) => {
    const parsed = parseISODate(value);
    if (parsed) {
      setVisibleMonth(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
    }
    onChange(value);
  };

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <Text variant="caption" style={{ color: c.mutedText }}>Payment date</Text>
        <Text variant="caption" className="text-primary-600 font-semibold">
          {isValidISODate(selectedDate) ? formatShortDate(selectedDate) : 'Choose date'}
        </Text>
      </View>

      <View className="flex-row gap-2">
        {quickDates.map((quick) => {
          const isSelected = quick.value === selectedDate;
          return (
            <Pressable
              key={quick.label}
              onPress={() => selectDate(quick.value)}
              className="flex-1 rounded-xl px-2 py-2 items-center"
              style={{
                backgroundColor: isSelected ? '#1B2B4B' : c.surface,
                borderWidth: 1,
                borderColor: isSelected ? '#1B2B4B' : c.border,
              }}
            >
              <Text
                variant="caption"
                style={{
                  color: isSelected ? '#fff' : c.text,
                  fontWeight: '600',
                }}
              >
                {quick.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View
        className="rounded-2xl p-3"
        style={{
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: error ? '#f87171' : c.border,
        }}
      >
        <View className="flex-row items-center justify-between mb-3">
          <Pressable
            onPress={() => setVisibleMonth((current) => addMonths(current, -1))}
            className="h-9 w-9 rounded-full items-center justify-center"
            style={{ backgroundColor: c.activeSurface }}
          >
            <Text variant="label" style={{ color: c.text }}>{'<'}</Text>
          </Pressable>
          <Text variant="label" style={{ color: c.text }}>{monthLabel}</Text>
          <Pressable
            onPress={() => setVisibleMonth((current) => addMonths(current, 1))}
            className="h-9 w-9 rounded-full items-center justify-center"
            style={{ backgroundColor: c.activeSurface }}
          >
            <Text variant="label" style={{ color: c.text }}>{'>'}</Text>
          </Pressable>
        </View>

        <View className="flex-row">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label, index) => (
            <View key={`${label}-${index}`} className="flex-1 items-center pb-2">
              <Text variant="caption" style={{ color: c.mutedText, fontWeight: '700' }}>{label}</Text>
            </View>
          ))}
        </View>

        {weeks.map((week, weekIndex) => (
          <View key={`week-${weekIndex}`} className="flex-row">
            {week.map((day, dayIndex) => {
              if (!day) {
                return <View key={`empty-${weekIndex}-${dayIndex}`} style={{ height: 40 }} className="flex-1" />;
              }

              const value = toISODate(new Date(
                visibleMonth.getFullYear(),
                visibleMonth.getMonth(),
                day,
              ));
              const isSelected = value === selectedDate;
              const isDueDate = value === dueDate;

              return (
                <View key={value} className="flex-1 items-center py-0.5">
                  <Pressable
                    onPress={() => selectDate(value)}
                    className={`h-9 w-9 rounded-full items-center justify-center ${
                      isSelected ? 'bg-primary-600' : isDueDate ? 'bg-accent-100' : 'bg-transparent'
                    }`}
                    style={isDueDate && !isSelected ? { backgroundColor: isDark ? c.chip : '#d0f2f0' } : undefined}
                  >
                    <Text
                      variant="label"
                      style={{
                        color: isSelected ? '#fff' : isDueDate ? c.section : c.text,
                        fontWeight: isSelected || isDueDate ? '700' : '500',
                      }}
                    >
                      {day}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      {!!error && (
        <Text variant="caption" className="text-red-500">{error}</Text>
      )}
    </View>
  );
}

function InfoCard({ children }: { children: React.ReactNode }) {
  const { colors: c } = useThemePreference();
  return (
    <View
      className="rounded-2xl px-4 py-3 gap-3"
      style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}
    >
      {children}
    </View>
  );
}

function InfoRow({
  label, value, valueStyle = {},
}: {
  label: string;
  value: string;
  valueStyle?: TextStyle;
}) {
  const { colors: c } = useThemePreference();
  return (
    <View className="flex-row items-center justify-between">
      <Text variant="caption" style={{ color: c.mutedText }}>{label}</Text>
      <Text
        variant="body"
        className="flex-1 ml-4 text-right"
        style={[{ color: c.text }, valueStyle]}
      >
        {value}
      </Text>
    </View>
  );
}
