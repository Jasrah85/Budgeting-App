import { useState, useEffect, useMemo } from 'react';
import {
  ScrollView, View, Pressable, Alert, Switch,
  TextInput, Image, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  useCreateBill,
  useUpdateBill,
  useBill,
  useCategories,
  useCreateCategory,
} from '@clarity/api';
import { Text } from '@clarity/ui';
import type { RecurrenceType, RecurrenceUnit } from '@clarity/api';

import { useHouseholdContext } from '../../components/providers/HouseholdProvider';
import { useThemePreference } from '../../components/providers/ThemeProvider';
import { LoadingState, ScreenState } from '../../components/feedback/ScreenState';
import { CategoryPickerModal } from '../../components/categories/CategoryPickerModal';
import { BILLER_LIBRARY, findBillers } from '../../services/billerLibrary';
import type { BillerEntry } from '../../services/billerLibrary';

// ── Constants ─────────────────────────────────────────────────

const RECURRENCE_UNIT_OPTIONS: Array<{ label: string; value: RecurrenceUnit }> = [
  { label: 'days', value: 'days' },
  { label: 'weeks', value: 'weeks' },
  { label: 'months', value: 'months' },
];

const BRAND_CATEGORY_STYLE: Record<string, { icon: string; color: string }> = {
  Streaming: { icon: 'TV', color: '#8b5cf6' },
  'Internet & Phone': { icon: 'IP', color: '#0ea5e9' },
  Utilities: { icon: 'UT', color: '#f59e0b' },
  Insurance: { icon: 'IN', color: '#3b82f6' },
  Housing: { icon: 'HM', color: '#1B2B4B' },
  Transport: { icon: 'TR', color: '#10b981' },
  Healthcare: { icon: 'HC', color: '#ef4444' },
  Education: { icon: 'ED', color: '#6366f1' },
  'Credit Cards': { icon: 'CC', color: '#2563eb' },
  Shopping: { icon: 'SH', color: '#db2777' },
  Other: { icon: 'OT', color: '#6b7280' },
};

// ── Screen ────────────────────────────────────────────────────

export default function AddBillScreen() {
  const router  = useRouter();
  const { id }  = useLocalSearchParams<{ id?: string }>();
  const isEdit  = !!id;
  const { colors: c, isDark } = useThemePreference();

  const { householdId } = useHouseholdContext();

  const { data: existingBill } = useBill(id ?? '');
  const { data: categories = [] } = useCategories(householdId ?? '');

  const createBill = useCreateBill();
  const updateBill = useUpdateBill();
  const createCategory = useCreateCategory();

  // ── Form state ────────────────────────────────────────────

  const [name,           setName]           = useState('');
  const [amount,         setAmount]         = useState('');
  const [dueDate,        setDueDate]        = useState(todayISO());
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>('custom');
  const [recurrenceInterval, setRecurrenceInterval] = useState('1');
  const [recurrenceUnit,     setRecurrenceUnit]     = useState<RecurrenceUnit>('months');
  const [categoryId,     setCategoryId]     = useState<string | null>(null);
  const [isShared,       setIsShared]       = useState(false);
  const [notes,          setNotes]          = useState('');
  const [logoUrl,        setLogoUrl]        = useState<string | null>(null);
  const [logoSearch,     setLogoSearch]     = useState('');
  const [errors,         setErrors]         = useState<Record<string, string>>({});

  // ── UI state ──────────────────────────────────────────────

  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showDatePicker,     setShowDatePicker]     = useState(false);
  const [billerSuggestions,  setBillerSuggestions]  = useState<BillerEntry[]>([]);

  // Pre-fill when editing
  useEffect(() => {
    if (existingBill && isEdit) {
      setName(existingBill.name);
      setAmount(String(existingBill.amount));
      setDueDate(existingBill.dueDate);
      const normalizedRecurrence = normalizeRecurrence(existingBill.recurrenceType);
      setRecurrenceType(normalizedRecurrence.type);
      setRecurrenceInterval(String(existingBill.recurrenceInterval ?? normalizedRecurrence.interval));
      setRecurrenceUnit(existingBill.recurrenceUnit ?? normalizedRecurrence.unit);
      setCategoryId(existingBill.categoryId ?? null);
      setIsShared(existingBill.isShared);
      setNotes(existingBill.notes ?? '');
      setLogoUrl(existingBill.logoUrl ?? null);
      setLogoSearch(existingBill.logoUrl ? existingBill.name : '');
    }
  }, [existingBill, isEdit]);

  const isLoading = isEdit && !existingBill;

  // ── Biller name suggestions ───────────────────────────────

  const handleNameChange = (value: string) => {
    setName(value);
    setErrors((cur) => ({ ...cur, name: '' }));

    setBillerSuggestions([]);
  };

  const selectCategoryForBrand = async (biller: BillerEntry) => {
    const hint = biller.categoryHint.trim();
    if (!hint) return;

    const match = categories.find(
      (c) => c.name.toLowerCase() === hint.toLowerCase()
    );
    if (match) {
      setCategoryId(match.id);
      return;
    }

    if (!householdId) return;
    const style = BRAND_CATEGORY_STYLE[hint] ?? BRAND_CATEGORY_STYLE.Other;
    if (!style) return;

    try {
      const created = await createCategory.mutateAsync({
        householdId,
        name: hint,
        icon: style.icon,
        color: style.color,
      });
      setCategoryId(created.id);
    } catch {
      const fallback = categories.find((c) => c.name.toLowerCase() === 'other');
      if (fallback) setCategoryId(fallback.id);
    }
  };

  const applyBillerSuggestion = async (biller: BillerEntry) => {
    setName(biller.name);
    setLogoUrl(biller.logoUrl);
    setLogoSearch(biller.name);
    setBillerSuggestions([]);
    await selectCategoryForBrand(biller);
  };

  const applyBrandLogo = async (biller: BillerEntry) => {
    if (!name.trim()) setName(biller.name);
    setLogoUrl(biller.logoUrl);
    setLogoSearch(biller.name);
    setBillerSuggestions([]);
    await selectCategoryForBrand(biller);
  };

  const logoMatches = useMemo(() => {
    const query = logoSearch.trim() || name.trim();
    return query ? findBillers(query, 8) : BILLER_LIBRARY.slice(0, 8);
  }, [logoSearch, name]);

  const selectedBillerName = useMemo(
    () => BILLER_LIBRARY.find((biller) => biller.logoUrl === logoUrl)?.name ?? null,
    [logoUrl]
  );

  // ── Save ─────────────────────────────────────────────────

  const handleSave = async () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Enter a bill name.';
    if (name.trim().length > 80) nextErrors.name = 'Keep the name under 80 characters.';

    const amt = Number(amount.trim());
    if (isNaN(amt) || amt <= 0) nextErrors.amount = 'Enter an amount greater than 0.';
    if (amt > 999999) nextErrors.amount = 'Enter an amount below $999,999.';

    if (!isValidISODate(dueDate)) {
      nextErrors.dueDate = `Use YYYY-MM-DD, like ${todayISO()}.`;
    }

    const interval = Number(recurrenceInterval.trim());
    if (recurrenceType === 'custom' && (!Number.isInteger(interval) || interval <= 0 || interval > 999)) {
      nextErrors.recurrence = 'Enter a repeat interval from 1 to 999.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (!householdId) { Alert.alert('No household', 'Set up a household first.'); return; }

    try {
      if (isEdit && id) {
        await updateBill.mutateAsync({
          id,
          input: {
            name: name.trim(),
            amount: amt,
            dueDate,
            recurrenceType,
            recurrenceInterval: recurrenceType === 'custom' ? interval : null,
            recurrenceUnit: recurrenceType === 'custom' ? recurrenceUnit : null,
            categoryId,
            isShared,
            logoUrl,
            notes: notes.trim() || null,
          },
        });
      } else {
        await createBill.mutateAsync({
          householdId,
          name: name.trim(),
          amount: amt,
          dueDate,
          recurrenceType,
          recurrenceInterval: recurrenceType === 'custom' ? interval : null,
          recurrenceUnit: recurrenceType === 'custom' ? recurrenceUnit : null,
          categoryId,
          isShared,
          logoUrl,
          notes: notes.trim() || null,
        });
      }
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  // ── Derived display ───────────────────────────────────────

  const selectedCategory = categories.find((c) => c.id === categoryId) ?? null;

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: c.page }} edges={['top']}>
        <LoadingState label="Loading bill..." />
      </SafeAreaView>
    );
  }

  if (!householdId) {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: c.page }} edges={['top']}>
        <View className="bg-primary-600 px-5 pt-4 pb-4 flex-row items-center gap-3">
          <Pressable onPress={() => router.back()}>
            <Text style={{ color: '#a1e5e1', fontSize: 20 }}>Back</Text>
          </Pressable>
          <Text variant="h2" style={{ color: '#fff' }}>New bill</Text>
        </View>
        <ScreenState
          tone="accent"
          title="Create a household first"
          message="Bills belong to a household so you can decide what is shared with your partner."
          actionLabel="Go to Settings"
          onAction={() => router.replace('/settings')}
        />
      </SafeAreaView>
    );
  }

  const isSaving = createBill.isPending || updateBill.isPending;

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: c.page }} edges={['top']}>
      {/* ── Header ── */}
      <View className="bg-primary-600 px-5 pt-4 pb-4 flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => router.back()}>
            <Text style={{ color: '#a1e5e1', fontSize: 16 }}>Back</Text>
          </Pressable>
          <Text variant="h2" style={{ color: '#fff' }}>
            {isEdit ? 'Edit bill' : 'New bill'}
          </Text>
        </View>
        <Pressable
          onPress={handleSave}
          disabled={isSaving}
          className="bg-accent-400 rounded-xl px-4 py-2"
        >
          <Text variant="label" style={{ color: '#1B2B4B' }}>
            {isSaving ? 'Saving...' : 'Save'}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerClassName="px-4 py-5 gap-5"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Biller logo (shown once selected via suggestion) ── */}
        {/* ── Name ── */}
        <FormField label="Bill name *" error={errors.name}>
          <TextInput
            value={name}
            onChangeText={handleNameChange}
            placeholder="e.g. Netflix, Rent, Phone"
            placeholderTextColor={c.mutedText}
            className="rounded-xl px-4 py-3 text-base"
            style={{
              color: c.text,
              backgroundColor: c.surface,
              borderWidth: 1,
              borderColor: errors.name ? '#f87171' : c.border,
            }}
          />

          {/* Biller suggestions dropdown */}
          {billerSuggestions.length > 0 && (
            <View style={{
              backgroundColor: c.surface,
              borderRadius: 12, borderWidth: 1, borderColor: c.border,
              marginTop: 4, overflow: 'hidden',
              shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, elevation: 3,
            }}>
              {billerSuggestions.map((biller) => (
                <Pressable
                  key={biller.name}
                  onPress={() => applyBillerSuggestion(biller)}
                  accessibilityRole="button"
                  accessibilityLabel={`Use ${biller.name} logo`}
                  style={({ pressed }) => ({
                    flexDirection: 'row', alignItems: 'center',
                    paddingHorizontal: 12, paddingVertical: 10,
                    backgroundColor: pressed ? c.activeSurface : c.surface,
                    borderBottomWidth: 1, borderBottomColor: c.border,
                  })}
                >
                  <Image
                    source={{ uri: biller.logoUrl }}
                    style={{ width: 32, height: 32, borderRadius: 8, marginRight: 10 }}
                    resizeMode="contain"
                  />
                  <View style={{ flex: 1 }}>
                    <Text variant="body" style={{ color: c.text, fontWeight: '600' }}>
                      {biller.name}
                    </Text>
                    <Text variant="caption" style={{ color: c.mutedText }}>
                      {biller.categoryHint}
                    </Text>
                  </View>
                </Pressable>
              ))}
              <Pressable
                onPress={() => {
                  setLogoUrl(null);
                  setBillerSuggestions([]);
                }}
                accessibilityRole="button"
                accessibilityLabel="Use no brand logo"
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  backgroundColor: pressed ? c.activeSurface : c.surface,
                  borderBottomWidth: 1,
                  borderBottomColor: c.border,
                })}
              >
                <View style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  marginRight: 10,
                  backgroundColor: c.activeSurface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Text variant="caption" style={{ color: c.mutedText, fontWeight: '700' }}>
                    Aa
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="body" style={{ color: c.text, fontWeight: '600' }}>
                    No brand logo
                  </Text>
                  <Text variant="caption" style={{ color: c.mutedText }}>
                    Use a simple text avatar instead
                  </Text>
                </View>
              </Pressable>
              <Pressable
                onPress={() => setBillerSuggestions([])}
                style={{ paddingVertical: 8, alignItems: 'center' }}
              >
                <Text variant="caption" style={{ color: c.mutedText }}>Dismiss</Text>
              </Pressable>
            </View>
          )}
        </FormField>

        {/* ── Amount ── */}
        <FormField label="Brand logo">
          <View style={{
            backgroundColor: c.surface,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: c.border,
            overflow: 'hidden',
          }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 12,
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: c.border,
            }}>
              <View style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                marginRight: 12,
                backgroundColor: c.activeSurface,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {logoUrl ? (
                  <Image
                    source={{ uri: logoUrl }}
                    style={{ width: 42, height: 42, borderRadius: 10 }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                ) : (
                  <Text variant="body" style={{ color: c.section, fontWeight: '800' }}>
                    {(name.trim().charAt(0) || 'A').toUpperCase()}
                  </Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="body" style={{ color: c.text, fontWeight: '700' }}>
                  {logoUrl ? selectedBillerName ?? 'Brand logo selected' : 'No brand logo'}
                </Text>
                <Text variant="caption" style={{ color: c.mutedText, marginTop: 2 }}>
                  {logoUrl ? 'Shown on bill cards and details' : 'Uses a text avatar instead'}
                </Text>
              </View>
            </View>

            <View style={{ padding: 12, gap: 10 }}>
              <TextInput
                value={logoSearch}
                onChangeText={setLogoSearch}
                placeholder="Search logos, cards, subscriptions..."
                placeholderTextColor={c.mutedText}
                autoCapitalize="none"
                className="rounded-xl px-4 py-3 text-base"
                style={{
                  color: c.text,
                  backgroundColor: c.surface,
                  borderWidth: 1,
                  borderColor: c.border,
                }}
              />

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <Pressable
                  onPress={() => {
                    setLogoUrl(null);
                    setLogoSearch('');
                    setBillerSuggestions([]);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: !logoUrl }}
                  accessibilityLabel="Use no brand logo"
                  style={({ pressed }) => ({
                    width: '31.5%',
                    minHeight: 106,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 8,
                    paddingVertical: 10,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: !logoUrl ? '#4ECDC4' : c.border,
                    backgroundColor: pressed ? c.activeSurface : !logoUrl ? c.chip : c.surface,
                  })}
                >
                  <View style={{
                    width: 42,
                    height: 42,
                    borderRadius: 11,
                    backgroundColor: c.activeSurface,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 8,
                  }}>
                    <Text variant="caption" style={{ color: c.mutedText, fontWeight: '800' }}>
                      Aa
                    </Text>
                  </View>
                  <Text variant="caption" style={{ color: c.text, fontWeight: '700', textAlign: 'center' }}>
                    No logo
                  </Text>
                  <Text variant="caption" style={{ color: c.mutedText, textAlign: 'center', marginTop: 2 }}>
                    Generic
                  </Text>
                </Pressable>

                {logoMatches.map((biller) => {
                  const isSelected = logoUrl === biller.logoUrl;
                  return (
                    <Pressable
                      key={biller.name}
                      onPress={() => applyBrandLogo(biller)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`Use ${biller.name} logo`}
                      style={({ pressed }) => ({
                        width: '31.5%',
                        minHeight: 106,
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingHorizontal: 8,
                        paddingVertical: 10,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: isSelected ? '#4ECDC4' : c.border,
                        backgroundColor: pressed ? c.activeSurface : isSelected ? c.chip : c.surface,
                      })}
                    >
                      <Image
                        source={{ uri: biller.logoUrl }}
                        style={{ width: 42, height: 42, borderRadius: 11, marginBottom: 8 }}
                        resizeMode="contain"
                        accessibilityIgnoresInvertColors
                      />
                      <Text variant="caption" style={{ color: c.text, fontWeight: '700', textAlign: 'center' }}>
                        {biller.name}
                      </Text>
                      <Text variant="caption" style={{ color: c.mutedText, textAlign: 'center', marginTop: 2 }}>
                        {biller.categoryHint}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </FormField>

        <FormField label="Amount *" error={errors.amount}>
          <View
            className="flex-row items-center rounded-xl overflow-hidden"
            style={{
              backgroundColor: c.surface,
              borderWidth: 1,
              borderColor: errors.amount ? '#f87171' : c.border,
            }}
          >
            <View
              className="px-3 py-3"
              style={{ backgroundColor: c.activeSurface, borderRightWidth: 1, borderRightColor: c.border }}
            >
              <Text variant="body" style={{ color: c.mutedText }}>$</Text>
            </View>
            <TextInput
              value={amount}
              onChangeText={(value) => {
                setAmount(value);
                setErrors((current) => ({ ...current, amount: '' }));
              }}
              placeholder="0.00"
              placeholderTextColor={c.mutedText}
              keyboardType="decimal-pad"
              className="flex-1 px-3 py-3 text-base"
              style={{ color: c.text }}
            />
          </View>
        </FormField>

        {/* ── Due date ── */}
        <FormField label="First due date *" error={errors.dueDate}>
          <Pressable
            onPress={() => setShowDatePicker(true)}
            accessibilityRole="button"
            accessibilityLabel="Choose first due date"
            className="rounded-xl px-4 py-3"
            style={{
              backgroundColor: c.surface,
              borderWidth: 1,
              borderColor: errors.dueDate ? '#f87171' : c.border,
            }}
          >
            <Text variant="body" style={{ color: c.text, fontWeight: '700' }}>
              {isValidISODate(dueDate) ? formatDisplayDate(dueDate) : 'Choose date'}
            </Text>
            <Text variant="caption" style={{ color: c.mutedText, marginTop: 4 }}>
              {dueDate}
            </Text>
          </Pressable>
        </FormField>

        {/* ── Recurrence ── */}
        <FormField label="Recurrence" error={errors.recurrence}>
          <View
            className="rounded-2xl p-3 gap-3"
            style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}
          >
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => setRecurrenceType('one_time')}
                className="flex-1 px-3 py-2 rounded-xl items-center"
                style={{
                  backgroundColor: recurrenceType === 'one_time' ? '#1B2B4B' : c.surface,
                  borderWidth: 1,
                  borderColor: recurrenceType === 'one_time' ? '#1B2B4B' : c.border,
                }}
              >
                <Text
                  variant="caption"
                  style={{
                    fontWeight: '600',
                    color: recurrenceType === 'one_time' ? '#fff' : c.text,
                  }}
                >
                  One time
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setRecurrenceType('custom')}
                className="flex-1 px-3 py-2 rounded-xl items-center"
                style={{
                  backgroundColor: recurrenceType === 'custom' ? '#1B2B4B' : c.surface,
                  borderWidth: 1,
                  borderColor: recurrenceType === 'custom' ? '#1B2B4B' : c.border,
                }}
              >
                <Text
                  variant="caption"
                  style={{
                    fontWeight: '600',
                    color: recurrenceType === 'custom' ? '#fff' : c.text,
                  }}
                >
                  Repeating
                </Text>
              </Pressable>
            </View>

            {recurrenceType === 'custom' && (
              <View className="gap-3">
                <View className="flex-row items-center gap-2">
                  <Text variant="body" style={{ color: c.mutedText }}>Every</Text>
                  <Pressable
                    onPress={() => {
                      const next = Math.max(1, Number(recurrenceInterval || '1') - 1);
                      setRecurrenceInterval(String(next));
                      setErrors((current) => ({ ...current, recurrence: '' }));
                    }}
                    className="h-10 w-10 rounded-xl items-center justify-center"
                    style={{ backgroundColor: c.activeSurface }}
                    accessibilityRole="button"
                    accessibilityLabel="Decrease recurrence interval"
                  >
                    <Text variant="label" style={{ color: c.text }}>-</Text>
                  </Pressable>
                  <TextInput
                    value={recurrenceInterval}
                    onChangeText={(value) => {
                      setRecurrenceInterval(value.replace(/[^0-9]/g, ''));
                      setErrors((current) => ({ ...current, recurrence: '' }));
                    }}
                    keyboardType="number-pad"
                    className="h-10 w-16 text-center rounded-xl text-base font-semibold"
                    style={{
                      color: c.text,
                      backgroundColor: c.surface,
                      borderWidth: 1,
                      borderColor: c.border,
                    }}
                  />
                  <Pressable
                    onPress={() => {
                      const next = Math.min(999, Number(recurrenceInterval || '0') + 1);
                      setRecurrenceInterval(String(next));
                      setErrors((current) => ({ ...current, recurrence: '' }));
                    }}
                    className="h-10 w-10 rounded-xl items-center justify-center"
                    style={{ backgroundColor: c.activeSurface }}
                    accessibilityRole="button"
                    accessibilityLabel="Increase recurrence interval"
                  >
                    <Text variant="label" style={{ color: c.text }}>+</Text>
                  </Pressable>
                </View>

                <View className="flex-row gap-2">
                  {RECURRENCE_UNIT_OPTIONS.map((unit) => {
                    const isSelected = recurrenceUnit === unit.value;
                    return (
                      <Pressable
                        key={unit.value}
                        onPress={() => setRecurrenceUnit(unit.value)}
                        className="flex-1 px-2 py-2 rounded-xl items-center"
                        style={{
                          backgroundColor: isSelected ? c.chip : c.surface,
                          borderWidth: 1,
                          borderColor: isSelected ? '#4ECDC4' : c.border,
                        }}
                      >
                        <Text
                          variant="caption"
                          style={{
                            color: isSelected ? c.section : c.text,
                            fontWeight: '700',
                          }}
                        >
                          {unit.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        </FormField>

        {/* ── Category ── */}
        <FormField label="Category">
          <Pressable
            onPress={() => setShowCategoryPicker(true)}
            style={{
              flexDirection: 'row', alignItems: 'center',
              backgroundColor: c.surface, borderRadius: 14,
              borderWidth: 1, borderColor: c.border,
              paddingHorizontal: 14, paddingVertical: 13,
            }}
          >
            {selectedCategory ? (
              <>
                <View style={{
                  width: 36, height: 36, borderRadius: 18,
                  backgroundColor: selectedCategory.color + '20',
                  alignItems: 'center', justifyContent: 'center',
                  marginRight: 10,
                }}>
                  <Text style={{ fontSize: 18 }}>{selectedCategory.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="body" style={{ color: c.text, fontWeight: '600' }}>
                    {selectedCategory.name}
                  </Text>
                </View>
                <Pressable
                  onPress={(e) => { e.stopPropagation(); setCategoryId(null); }}
                  hitSlop={8}
                >
                  <Text variant="caption" style={{ color: c.mutedText, fontSize: 16 }}>x</Text>
                </Pressable>
              </>
            ) : (
              <>
                <View style={{
                  width: 36, height: 36, borderRadius: 18,
                  backgroundColor: c.activeSurface,
                  alignItems: 'center', justifyContent: 'center',
                  marginRight: 10,
                }}>
                  <Text style={{ fontSize: 18 }}>OT</Text>
                </View>
                <Text variant="body" style={{ color: c.mutedText, flex: 1 }}>
                  Choose a category…
                </Text>
                <Text style={{ color: c.mutedText, fontSize: 16 }}>{'>'}</Text>
              </>
            )}
          </Pressable>
        </FormField>

        {/* ── Shared toggle ── */}
        {!!selectedBillerName && !!selectedCategory && (
          <Text variant="caption" style={{ color: c.mutedText, marginTop: -16 }}>
            Suggested from {selectedBillerName}. You can change this anytime.
          </Text>
        )}

        <View
          className="rounded-2xl px-4 py-4 flex-row items-center justify-between"
          style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}
        >
          <View className="flex-1 mr-4">
            <Text variant="body" style={{ color: c.text, fontWeight: '600' }}>Share with partner</Text>
            <Text variant="caption" style={{ color: c.mutedText, marginTop: 2 }}>
              {isShared
                ? 'Your partner can see this bill'
                : 'Only you can see this bill'}
            </Text>
          </View>
          <Switch
            value={isShared}
            onValueChange={setIsShared}
            trackColor={{ false: isDark ? '#334155' : '#e5e7eb', true: '#4ECDC4' }}
            thumbColor="#fff"
          />
        </View>

        {/* ── Notes ── */}
        <FormField label="Notes (optional)">
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Any extra details..."
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            placeholderTextColor={c.mutedText}
            className="rounded-xl px-4 py-3 text-base"
            style={{
              minHeight: 80,
              color: c.text,
              backgroundColor: c.surface,
              borderWidth: 1,
              borderColor: c.border,
            }}
          />
        </FormField>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Category Picker Modal ── */}
      {householdId && (
        <CategoryPickerModal
          visible={showCategoryPicker}
          householdId={householdId}
          selectedId={categoryId}
          onSelect={(id) => setCategoryId(id)}
          onClose={() => setShowCategoryPicker(false)}
        />
      )}

      <DatePickerModal
        visible={showDatePicker}
        selectedDate={dueDate}
        onSelect={(value) => {
          setDueDate(value);
          setErrors((current) => ({ ...current, dueDate: '' }));
          setShowDatePicker(false);
        }}
        onClose={() => setShowDatePicker(false)}
      />
    </SafeAreaView>
  );
}

// ── Helpers ───────────────────────────────────────────────────

function DatePickerModal({
  visible,
  selectedDate,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selectedDate: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  const { colors: c } = useThemePreference();
  const initialDate = parseISODate(selectedDate) ?? new Date();
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1),
  );

  useEffect(() => {
    if (!visible) return;
    const nextDate = parseISODate(selectedDate) ?? new Date();
    setVisibleMonth(new Date(nextDate.getFullYear(), nextDate.getMonth(), 1));
  }, [selectedDate, visible]);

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

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1" style={{ backgroundColor: c.page }} edges={['top', 'bottom']}>
        <View
          className="px-4 py-3 flex-row items-center justify-between"
          style={{ backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.border }}
        >
          <Pressable onPress={onClose} hitSlop={8}>
            <Text variant="body" style={{ color: c.mutedText }}>Cancel</Text>
          </Pressable>
          <Text variant="h3" style={{ color: c.text }}>Choose date</Text>
          <Pressable onPress={() => onSelect(todayISO())} hitSlop={8}>
            <Text variant="body" className="text-primary-600 font-semibold">Today</Text>
          </Pressable>
        </View>

        <View className="p-4">
          <View
            className="rounded-2xl p-4"
            style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}
          >
            <View className="flex-row items-center justify-between mb-4">
              <Pressable
                onPress={() => setVisibleMonth((current) => addMonths(current, -1))}
                className="h-10 w-10 rounded-full items-center justify-center"
                style={{ backgroundColor: c.activeSurface }}
                accessibilityRole="button"
                accessibilityLabel="Previous month"
              >
                <Text variant="label" style={{ color: c.text }}>{'<'}</Text>
              </Pressable>
              <Text variant="h3" style={{ color: c.text }}>{monthLabel}</Text>
              <Pressable
                onPress={() => setVisibleMonth((current) => addMonths(current, 1))}
                className="h-10 w-10 rounded-full items-center justify-center"
                style={{ backgroundColor: c.activeSurface }}
                accessibilityRole="button"
                accessibilityLabel="Next month"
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
                    return <View key={`empty-${weekIndex}-${dayIndex}`} style={{ height: 46 }} className="flex-1" />;
                  }

                  const value = toISODate(new Date(
                    visibleMonth.getFullYear(),
                    visibleMonth.getMonth(),
                    day,
                  ));
                  const isSelected = value === selectedDate;

                  return (
                    <View key={value} className="flex-1 items-center py-1">
                      <Pressable
                        onPress={() => onSelect(value)}
                        className={`h-10 w-10 rounded-full items-center justify-center ${
                          isSelected ? 'bg-primary-600' : 'bg-transparent'
                        }`}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={formatDisplayDate(value)}
                      >
                        <Text
                          variant="label"
                          style={{
                            color: isSelected ? '#fff' : c.text,
                            fontWeight: isSelected ? '800' : '600',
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
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function todayISO(): string {
  return new Date().toISOString().split('T')[0]!;
}

function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00');
  return !isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function parseISODate(value: string): Date | null {
  if (!isValidISODate(value)) return null;
  return new Date(value + 'T00:00:00');
}

function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function formatDisplayDate(value: string): string {
  const date = parseISODate(value);
  if (!date) return value;
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function normalizeRecurrence(type: RecurrenceType): {
  type: RecurrenceType;
  interval: number;
  unit: RecurrenceUnit;
} {
  switch (type) {
    case 'one_time':
      return { type: 'one_time', interval: 1, unit: 'months' };
    case 'daily':
      return { type: 'custom', interval: 1, unit: 'days' };
    case 'weekly':
      return { type: 'custom', interval: 1, unit: 'weeks' };
    case 'bi_weekly':
      return { type: 'custom', interval: 2, unit: 'weeks' };
    case 'quarterly':
      return { type: 'custom', interval: 3, unit: 'months' };
    case 'yearly':
      return { type: 'custom', interval: 12, unit: 'months' };
    case 'monthly':
    case 'custom':
    default:
      return { type: 'custom', interval: 1, unit: 'months' };
  }
}

function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  const { colors: c } = useThemePreference();
  return (
    <View className="gap-1.5">
      <Text variant="label" style={{ color: c.text }}>{label}</Text>
      {children}
      {!!error && (
        <Text variant="caption" className="text-red-500">
          {error}
        </Text>
      )}
    </View>
  );
}
