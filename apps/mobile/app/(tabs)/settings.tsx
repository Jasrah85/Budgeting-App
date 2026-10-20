import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, Alert, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  supabase,
  useBills,
  useCreateHousehold,
  useNotificationPreferencesForBills,
  useUpdateHousehold,
  useInvitePartner,
  useUpsertNotificationPreferences,
  useHouseholdInvites,
} from '@clarity/api';
import { Button, Input, Text } from '@clarity/ui';
import type { Household } from '@clarity/api';

import { useAuth }             from '../../components/providers/AuthProvider';
import { useHouseholdContext } from '../../components/providers/HouseholdProvider';
import { LoadingState } from '../../components/feedback/ScreenState';
import { AppHeader } from '../../components/navigation/AppHeader';
import { useThemePreference } from '../../components/providers/ThemeProvider';
import {
  cancelBillReminders,
  getScheduledBillReminderCount,
  syncBillReminders,
} from '../../services/notifications';

const REMINDER_DAY_OPTIONS = [
  { label: 'Due day', value: 0 },
  { label: '1 day',  value: 1 },
  { label: '3 days', value: 3 },
  { label: '1 week', value: 7 },
];

export default function SettingsScreen() {
  const { session } = useAuth();
  const { mode, setMode, isDark, colors: c } = useThemePreference();
  const {
    households,
    activeHousehold,
    activeHouseholdId,
    members,
    hasHouseholds,
    isLoading,
    setActiveHouseholdId,
  } = useHouseholdContext();

  const createHousehold = useCreateHousehold();
  const updateHousehold = useUpdateHousehold();
  const invitePartner   = useInvitePartner();

  const { data: activeBills = [] } = useBills({ isActive: true, householdId: activeHouseholdId ?? undefined });
  const activeBillIds = activeBills.map((b) => b.id);
  const { data: notificationPreferences = [] } = useNotificationPreferencesForBills(activeBillIds);
  const upsertNotificationPreferences = useUpsertNotificationPreferences();

  const [showCreateForm, setShowCreateForm]   = useState(false);
  const [newHouseholdName, setNewHouseholdName] = useState('');
  const [householdNameError, setHouseholdNameError] = useState('');
  const [householdName, setHouseholdName]     = useState('');
  const [inviteEmail, setInviteEmail]         = useState('');
  const [inviteEmailError, setInviteEmailError] = useState('');

  const [remindersEnabled, setRemindersEnabled]           = useState(false);
  const [reminderDays, setReminderDays]                   = useState([1]);
  const [scheduledReminderCount, setScheduledReminderCount] = useState(0);
  const [remindersSyncing, setRemindersSyncing]           = useState(false);

  const me = members.find((m) => m.userId === session?.user.id);

  // Keep name field in sync with active household
  useEffect(() => {
    setHouseholdName(activeHousehold?.name ?? '');
  }, [activeHousehold?.id]);

  useEffect(() => {
    getScheduledBillReminderCount()
      .then((count) => {
        setScheduledReminderCount(count);
        setRemindersEnabled(count > 0);
      })
      .catch(() => setScheduledReminderCount(0));
  }, []);

  useEffect(() => {
    if (notificationPreferences.length === 0) return;
    const enabled = notificationPreferences.filter((p) => p.isEnabled);
    const source  = enabled[0] ?? notificationPreferences[0];
    setRemindersEnabled(enabled.length > 0);
    setReminderDays(source?.daysBefore.length ? source.daysBefore : [1]);
  }, [notificationPreferences]);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => supabase.auth.signOut() },
    ]);
  };

  const handleCreateHousehold = async () => {
    const name = newHouseholdName.trim();
    setHouseholdNameError('');
    if (name.length > 60) {
      setHouseholdNameError('Keep the household name under 60 characters.');
      return;
    }
    try {
      const created = await createHousehold.mutateAsync(name || 'Our Household');
      setNewHouseholdName('');
      setShowCreateForm(false);
      setActiveHouseholdId(created.id);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const handleSaveName = async () => {
    if (!activeHouseholdId) return;
    setHouseholdNameError('');
    const name = householdName.trim();
    if (name.length > 60) {
      setHouseholdNameError('Keep the household name under 60 characters.');
      return;
    }
    try {
      await updateHousehold.mutateAsync({ id: activeHouseholdId, name: name || 'Our Household' });
      Alert.alert('Saved');
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const handleInvite = async () => {
    if (!activeHouseholdId || !inviteEmail.trim()) return;
    const email = inviteEmail.trim().toLowerCase();
    setInviteEmailError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setInviteEmailError('Enter a valid email address.');
      return;
    }
    try {
      await invitePartner.mutateAsync({ householdId: activeHouseholdId, email });
      setInviteEmail('');
      Alert.alert('Invite sent', `An invite was sent to ${email}.`);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const handleToggleReminderDay = (day: number) => {
    setReminderDays((current) => {
      if (current.includes(day)) {
        const next = current.filter((v) => v !== day);
        return next.length > 0 ? next : current;
      }
      return [...current, day].sort((a, b) => a - b);
    });
  };

  const handleSyncReminders = async (enabled = remindersEnabled) => {
    if (!enabled) {
      setRemindersSyncing(true);
      try {
        await cancelBillReminders();
        if (activeBillIds.length > 0) {
          await upsertNotificationPreferences.mutateAsync({
            billIds: activeBillIds,
            daysBefore: reminderDays,
            isEnabled: false,
          });
        }
        setRemindersEnabled(false);
        setScheduledReminderCount(0);
      } finally {
        setRemindersSyncing(false);
      }
      return;
    }

    if (activeBills.length === 0) {
      Alert.alert('No active bills', 'Add an active bill before turning on reminders.');
      setRemindersEnabled(false);
      return;
    }

    setRemindersSyncing(true);
    try {
      const result = await syncBillReminders(activeBills, {
        enabled: true,
        daysBefore: reminderDays,
      });

      if (!result.permissionGranted) {
        setRemindersEnabled(false);
        setScheduledReminderCount(0);
        Alert.alert(
          'Notifications disabled',
          'NextDollar needs notification permission before it can schedule bill reminders.',
        );
        return;
      }

      setRemindersEnabled(true);
      setScheduledReminderCount(result.scheduled);
      await upsertNotificationPreferences.mutateAsync({
        billIds: activeBillIds,
        daysBefore: reminderDays,
        isEnabled: true,
      });
      Alert.alert(
        'Reminders updated',
        result.scheduled === 0
          ? 'No future reminders were scheduled. Check that your active bills have future due dates.'
          : `${result.scheduled} bill reminders are scheduled.`,
      );
    } catch (error: any) {
      Alert.alert('Reminder sync failed', error.message ?? 'Please try again.');
    } finally {
      setRemindersSyncing(false);
    }
  };

  return (
    <SafeAreaView className="flex-1" edges={[]} style={{ backgroundColor: c.page }}>
      <AppHeader />

      {isLoading ? (
        <LoadingState label="Loading..." />
      ) : (
        <ScrollView contentContainerClassName="px-4 py-5 gap-6" showsVerticalScrollIndicator={false}>

          {/* ── Profile ── */}
          <SettingsSection title="Profile">
            <Row label="Email" value={session?.user.email ?? ''} />
            {me?.profile?.displayName && (
              <Row label="Display name" value={me.profile.displayName} />
            )}
          </SettingsSection>

          {/* Display */}
          <SettingsSection title="Display">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 mr-4">
                <Text variant="body" style={{ color: c.text, fontWeight: '700' }}>
                  Dark mode
                </Text>
                <Text variant="caption" className="mt-0.5" style={{ color: c.mutedText }}>
                  Use a darker color theme for low-light viewing.
                </Text>
              </View>
              <Switch
                value={mode === 'dark'}
                onValueChange={(enabled) => setMode(enabled ? 'dark' : 'light')}
                trackColor={{ false: '#d1d5db', true: '#4ECDC4' }}
                thumbColor={isDark ? '#f9fafb' : '#ffffff'}
              />
            </View>
          </SettingsSection>

          {/* ── Households ── */}
          <SettingsSection title="Households">
            {!hasHouseholds ? (
              <View className="gap-3">
                <Text variant="body" style={{ color: c.text }}>
                  Create a household to start tracking bills.
                </Text>
                <Input
                  label="Household name"
                  value={newHouseholdName}
                  onChangeText={(v) => { setNewHouseholdName(v); setHouseholdNameError(''); }}
                  placeholder="Our Household"
                  error={householdNameError}
                />
                <Button
                  label={createHousehold.isPending ? 'Creating...' : 'Create Household'}
                  onPress={handleCreateHousehold}
                  disabled={createHousehold.isPending}
                  fullWidth
                />
              </View>
            ) : (
              <View className="gap-5">

                {/* ── Household list with switcher ── */}
                <View className="gap-2">
                  {households.map((h) => (
                    <HouseholdRow
                      key={h.id}
                      household={h}
                      isActive={h.id === activeHouseholdId}
                      onSelect={() => setActiveHouseholdId(h.id)}
                    />
                  ))}
                </View>

                {/* ── Add another household ── */}
                {showCreateForm ? (
                  <View className="gap-2 pt-2" style={{ borderTopWidth: 1, borderTopColor: c.border }}>
                    <Text variant="label" style={{ color: c.text, fontWeight: '700' }}>
                      New household
                    </Text>
                    <Input
                      label="Name"
                      value={newHouseholdName}
                      onChangeText={(v) => { setNewHouseholdName(v); setHouseholdNameError(''); }}
                      placeholder="Farm, RV Trip, etc."
                      error={householdNameError}
                    />
                    <View className="flex-row gap-2">
                      <View className="flex-1">
                        <Button
                          label={createHousehold.isPending ? 'Creating...' : 'Create'}
                          onPress={handleCreateHousehold}
                          disabled={createHousehold.isPending}
                          fullWidth
                        />
                      </View>
                      <View className="flex-1">
                        <Button
                          label="Cancel"
                          onPress={() => { setShowCreateForm(false); setNewHouseholdName(''); setHouseholdNameError(''); }}
                          variant="secondary"
                          fullWidth
                        />
                      </View>
                    </View>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => setShowCreateForm(true)}
                    className="flex-row items-center gap-2 pt-2"
                    style={{ borderTopWidth: 1, borderTopColor: c.border }}
                  >
                    <Text style={{ color: c.accent, fontSize: 18, lineHeight: 20 }}>+</Text>
                    <Text variant="label" style={{ color: c.accent }}>Add another household</Text>
                  </Pressable>
                )}

                {/* ── Active household settings ── */}
                {activeHousehold && (
                  <View className="gap-4 pt-2" style={{ borderTopWidth: 1, borderTopColor: c.border }}>
                    <Text variant="label" style={{ color: c.section, fontWeight: '700' }}>
                      {activeHousehold.name}
                    </Text>

                    {/* Rename */}
                    <View className="flex-row gap-2 items-end">
                      <View className="flex-1">
                        <Input
                          label="Rename"
                          value={householdName}
                          onChangeText={(v) => { setHouseholdName(v); setHouseholdNameError(''); }}
                          placeholder="Household name"
                          error={householdNameError}
                        />
                      </View>
                      <Pressable
                        onPress={handleSaveName}
                        disabled={updateHousehold.isPending}
                        className={`rounded-xl px-4 py-3 ${updateHousehold.isPending ? 'opacity-50' : ''}`}
                        style={{ backgroundColor: '#1B2B4B' }}
                      >
                        <Text variant="label" style={{ color: '#fff' }}>
                          {updateHousehold.isPending ? '...' : 'Save'}
                        </Text>
                      </Pressable>
                    </View>

                    {/* Members */}
                    <View className="gap-2">
                      <Text variant="label" style={{ color: c.text, fontWeight: '700' }}>Members</Text>
                      {members.map((m) => (
                        <View key={m.id} className="flex-row items-center justify-between">
                          <View>
                            <Text variant="body" style={{ color: c.text, fontWeight: '700' }}>
                              {m.profile?.displayName ?? 'Unknown'}
                              {m.userId === session?.user.id ? ' (you)' : ''}
                            </Text>
                            <Text variant="caption" className="capitalize" style={{ color: c.text }}>
                              {m.role}
                            </Text>
                          </View>
                          <View className="px-2 py-0.5 rounded-full bg-accent-100">
                            <Text variant="caption" style={{ color: c.accent, fontWeight: '700' }}>Active</Text>
                          </View>
                        </View>
                      ))}
                    </View>

                    {/* Invite */}
                    {me?.role === 'owner' && (
                      <View className="gap-2 pt-2" style={{ borderTopWidth: 1, borderTopColor: c.border }}>
                        <Text variant="label" style={{ color: c.text, fontWeight: '700' }}>Invite member</Text>
                        <Input
                          label="Email"
                          value={inviteEmail}
                          onChangeText={(v) => { setInviteEmail(v); setInviteEmailError(''); }}
                          placeholder="someone@example.com"
                          keyboardType="email-address"
                          autoCapitalize="none"
                          error={inviteEmailError}
                        />
                        <ThemedActionButton
                          label={invitePartner.isPending ? 'Sending...' : 'Send Invite'}
                          onPress={handleInvite}
                          disabled={invitePartner.isPending || !inviteEmail.trim()}
                        />
                      </View>
                    )}
                  </View>
                )}
              </View>
            )}
          </SettingsSection>

          {/* ── Bill reminders ── */}
          <SettingsSection title="Bill reminders">
            <View className="gap-4">
              <View className="flex-row items-center justify-between">
                <View className="flex-1 mr-4">
                  <Text variant="body" style={{ color: c.text, fontWeight: '700' }}>
                    Local notifications
                  </Text>
                  <Text variant="caption" className="mt-0.5" style={{ color: c.text }}>
                    Schedule reminders at 9:00 AM before active bills are due.
                  </Text>
                </View>
                <Switch
                  value={remindersEnabled}
                  disabled={remindersSyncing}
                  onValueChange={(enabled) => {
                    setRemindersEnabled(enabled);
                    handleSyncReminders(enabled);
                  }}
                  trackColor={{ false: '#d1d5db', true: '#4ECDC4' }}
                  thumbColor={isDark ? '#f9fafb' : '#ffffff'}
                />
              </View>

              <View className="gap-2">
                <Text variant="label" style={{ color: c.text, fontWeight: '700' }}>Remind me</Text>
                <View className="flex-row flex-wrap gap-2">
                  {REMINDER_DAY_OPTIONS.map((option) => {
                    const isSelected = reminderDays.includes(option.value);
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => handleToggleReminderDay(option.value)}
                        className={`px-3 py-2 rounded-full border ${
                          isSelected ? 'bg-primary-600 border-primary-600' : ''
                        }`}
                        style={
                          isSelected
                            ? { backgroundColor: '#1B2B4B', borderColor: '#1B2B4B' }
                            : { backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 }
                        }
                      >
                        <Text
                          variant="caption"
                          style={{ color: isSelected ? '#fff' : c.text, fontWeight: '700' }}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View
                className="rounded-2xl p-3"
                style={{ backgroundColor: c.activeSurface, borderColor: c.border, borderWidth: 1 }}
              >
                <Text variant="caption" style={{ color: c.text, fontWeight: '700' }}>
                  Scheduled reminders
                </Text>
                <Text variant="h3" className="mt-0.5" style={{ color: c.section }}>
                  {scheduledReminderCount}
                </Text>
              </View>

              <ThemedActionButton
                label={remindersSyncing ? 'Updating...' : 'Update reminders'}
                onPress={() => handleSyncReminders(true)}
                disabled={remindersSyncing || activeBills.length === 0}
              />
            </View>
          </SettingsSection>

          {/* ── Account ── */}
          <SettingsSection title="Account">
            <Button label="Sign Out" onPress={handleSignOut} variant="danger" fullWidth />
          </SettingsSection>

          <View style={{ height: 32 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

// ── Sub-components ────────────────────────────────────────────

function HouseholdRow({
  household,
  isActive,
  onSelect,
}: {
  household: Household;
  isActive: boolean;
  onSelect: () => void;
}) {
  const { colors: c } = useThemePreference();

  return (
    <Pressable
      onPress={onSelect}
      className="flex-row items-center justify-between rounded-2xl px-4 py-3"
      style={{
        backgroundColor: isActive ? c.activeSurface : c.surface,
        borderColor: isActive ? c.section : c.border,
        borderWidth: 1,
      }}
    >
      <Text variant="body" style={{ color: c.text, fontWeight: isActive ? '700' : '400' }}>
        {household.name}
      </Text>
      {isActive ? (
        <View
          className="px-2 py-0.5 rounded-full"
          style={{ backgroundColor: c.section }}
        >
          <Text variant="caption" style={{ color: '#fff', fontWeight: '700' }}>Active</Text>
        </View>
      ) : (
        <Text variant="caption" style={{ color: c.accent, fontWeight: '700' }}>Switch</Text>
      )}
    </Pressable>
  );
}

function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors: c } = useThemePreference();

  return (
    <View className="gap-3">
      <Text variant="h3" style={{ color: c.section }}>{title}</Text>
      <View
        className="rounded-2xl p-4 gap-4"
        style={{ backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 }}
      >
        {children}
      </View>
    </View>
  );
}

function ThemedActionButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors: c, isDark } = useThemePreference();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className="rounded-xl px-4 py-3 items-center justify-center w-full"
      style={({ pressed }) => ({
        backgroundColor: disabled
          ? c.activeSurface
          : isDark
            ? pressed ? '#5ecbc4' : c.accent
            : pressed ? '#152238' : '#1B2B4B',
        borderWidth: 1,
        borderColor: disabled ? c.border : isDark ? c.accent : '#1B2B4B',
        opacity: disabled ? 0.75 : 1,
      })}
    >
      <Text
        variant="label"
        style={{
          color: disabled ? c.mutedText : isDark ? '#071016' : '#ffffff',
          fontWeight: '700',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const { colors: c } = useThemePreference();

  return (
    <View>
      <Text variant="caption" style={{ color: c.text, fontWeight: '700' }}>{label}</Text>
      <Text variant="body" className="mt-0.5" style={{ color: c.text }}>{value}</Text>
    </View>
  );
}
