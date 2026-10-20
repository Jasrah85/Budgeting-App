import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useInviteByToken, useAcceptInvite } from '@clarity/api';
import { Text } from '@clarity/ui';

import { useHouseholdContext } from '../../components/providers/HouseholdProvider';
import { useThemePreference } from '../../components/providers/ThemeProvider';
import { LoadingState } from '../../components/feedback/ScreenState';

// ── Helpers ───────────────────────────────────────────────────

function daysUntil(isoString: string): number {
  const diff = new Date(isoString).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

// ── Screen ────────────────────────────────────────────────────

export default function InviteScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const router = useRouter();
  const { hasHouseholds: hasHousehold, isLoading: householdLoading } = useHouseholdContext();
  const { colors: c } = useThemePreference();

  const {
    data: invite,
    isLoading: inviteLoading,
    isError,
  } = useInviteByToken(token ?? '');

  const acceptInvite = useAcceptInvite();
  const [accepted, setAccepted] = useState(false);

  // ── Derived state ─────────────────────────────────────────

  const isLoading = inviteLoading || householdLoading;

  const isExpired =
    !!invite?.expiresAt && new Date(invite.expiresAt) < new Date();

  const isAlreadyUsed = !!invite?.acceptedAt;

  const isInvalid = !isLoading && (isError || !invite);

  const daysLeft = invite?.expiresAt ? daysUntil(invite.expiresAt) : 0;

  // ── Handlers ─────────────────────────────────────────────

  const handleAccept = async () => {
    if (!token) return;
    try {
      await acceptInvite.mutateAsync(token);
      setAccepted(true);
      // Brief pause so the user sees the success state, then go to app.
      setTimeout(() => router.replace('/(tabs)'), 1600);
    } catch (e: any) {
      const msg: string = e?.message ?? '';
      if (msg.includes('already') || msg.includes('duplicate')) {
        Alert.alert(
          'Already a member',
          'You are already a member of a household. Each account can only belong to one household.',
        );
      } else {
        Alert.alert('Could not accept invite', msg || 'Please try again.');
      }
    }
  };

  const handleGoHome = () => router.replace('/(tabs)');

  // ── Render: loading ───────────────────────────────────────

  if (isLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.page }}>
        <LoadingState label="Loading invite…" />
      </SafeAreaView>
    );
  }

  // ── Render: success ───────────────────────────────────────

  if (accepted) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.page }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
          <View style={{
            width: 72, height: 72, borderRadius: 36,
            backgroundColor: '#e6fbf9', alignItems: 'center', justifyContent: 'center',
            marginBottom: 20,
          }}>
            <Text style={{ fontSize: 36 }}>✓</Text>
          </View>
          <Text variant="h2" style={{ color: c.text, textAlign: 'center', marginBottom: 8 }}>
            You're in!
          </Text>
          <Text variant="body" style={{ color: c.mutedText, textAlign: 'center' }}>
            You've joined {invite?.householdName}. Taking you to your dashboard…
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Render: invalid / expired / already used ──────────────

  if (isInvalid || isExpired || isAlreadyUsed) {
    const title = isAlreadyUsed
      ? 'Invite already used'
      : isExpired
        ? 'Invite expired'
        : 'Invite not found';
    const message = isAlreadyUsed
      ? 'This invite link has already been accepted.'
      : isExpired
        ? 'This invite link has expired. Ask the household owner to send a new one.'
        : 'This invite link is invalid or has been revoked.';

    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.page }}>
        <NavBar onBack={handleGoHome} label="Invite" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
          <View style={{
            width: 72, height: 72, borderRadius: 36,
            backgroundColor: '#fef2f2', alignItems: 'center', justifyContent: 'center',
            marginBottom: 20,
          }}>
            <Text style={{ fontSize: 32, color: '#ef4444' }}>!</Text>
          </View>
          <Text variant="h2" style={{ color: c.text, textAlign: 'center', marginBottom: 8 }}>
            {title}
          </Text>
          <Text variant="body" style={{ color: c.mutedText, textAlign: 'center', marginBottom: 32 }}>
            {message}
          </Text>
          <Pressable
            onPress={handleGoHome}
            style={{ backgroundColor: '#1B2B4B', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 32 }}
          >
            <Text variant="label" style={{ color: '#fff' }}>Go to dashboard</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── Render: already in a household ───────────────────────

  if (hasHousehold) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.page }}>
        <NavBar onBack={handleGoHome} label="Invite" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
          <View style={{
            width: 72, height: 72, borderRadius: 36,
            backgroundColor: '#fef3c7', alignItems: 'center', justifyContent: 'center',
            marginBottom: 20,
          }}>
            <Text style={{ fontSize: 32 }}>⚠</Text>
          </View>
          <Text variant="h2" style={{ color: c.text, textAlign: 'center', marginBottom: 8 }}>
            Already in a household
          </Text>
          <Text variant="body" style={{ color: c.mutedText, textAlign: 'center', marginBottom: 32 }}>
            Your account is already linked to a household. Each NextDollar account can only belong to one
            household at a time.
          </Text>
          <Pressable
            onPress={handleGoHome}
            style={{ backgroundColor: '#1B2B4B', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 32 }}
          >
            <Text variant="label" style={{ color: '#fff' }}>Go to dashboard</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── Render: main accept UI ────────────────────────────────

  if (!invite) {
    return null;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.page }} edges={['top', 'bottom']}>
      <NavBar onBack={handleGoHome} label="Invite" />

      <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 32, paddingBottom: 24 }}>

        {/* Brand + illustration area */}
        <View style={{ alignItems: 'center', marginBottom: 40 }}>
          <View style={{
            width: 88, height: 88, borderRadius: 28,
            backgroundColor: '#e6fbf9',
            alignItems: 'center', justifyContent: 'center',
            marginBottom: 24,
          }}>
            <Text style={{ fontSize: 44 }}>🏠</Text>
          </View>

          <View style={{
            backgroundColor: '#4ECDC4',
            borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4,
            marginBottom: 16,
          }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#fff', letterSpacing: 0.5 }}>
              HOUSEHOLD INVITE
            </Text>
          </View>

          <Text variant="h2" style={{ color: c.text, textAlign: 'center', marginBottom: 8 }}>
            You've been invited to join
          </Text>
          <Text style={{ fontSize: 26, fontWeight: '800', color: c.section, textAlign: 'center', marginBottom: 12 }}>
            {invite.householdName}
          </Text>
          <Text variant="body" style={{ color: c.mutedText, textAlign: 'center' }}>
            Sent to {invite.email}
          </Text>
        </View>

        {/* Detail card */}
        <View style={{
          backgroundColor: c.surface,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: c.border,
          padding: 20,
          marginBottom: 32,
          gap: 14,
        }}>
          <DetailRow
            icon="📋"
            label="Household"
            value={invite.householdName}
          />
          <View style={{ height: 1, backgroundColor: c.border }} />
          <DetailRow
            icon="⏱"
            label="Expires"
            value={
              daysLeft === 0
                ? 'Expires today'
                : daysLeft === 1
                  ? 'Expires tomorrow'
                  : `Expires in ${daysLeft} days`
            }
          />
          <View style={{ height: 1, backgroundColor: c.border }} />
          <DetailRow
            icon="🔒"
            label="Privacy"
            value="Bills stay private unless you choose to share them"
          />
        </View>

        {/* CTA */}
        <Pressable
          onPress={handleAccept}
          disabled={acceptInvite.isPending}
          style={({ pressed }) => ({
            backgroundColor: acceptInvite.isPending ? '#93adc8' : pressed ? '#152236' : '#1B2B4B',
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: 'center',
            marginBottom: 12,
          })}
        >
          <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700' }}>
            {acceptInvite.isPending ? 'Joining…' : 'Accept & Join Household'}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleGoHome}
          disabled={acceptInvite.isPending}
          style={{ paddingVertical: 12, alignItems: 'center' }}
        >
          <Text variant="body" style={{ color: c.mutedText }}>Maybe later</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// ── Sub-components ────────────────────────────────────────────

function NavBar({ onBack, label }: { onBack: () => void; label: string }) {
  const { colors: c } = useThemePreference();
  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      backgroundColor: c.surface,
    }}>
      <Pressable
        onPress={onBack}
        style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, padding: 4, marginRight: 8 })}
        accessibilityLabel="Go back"
      >
        <Text style={{ fontSize: 16, color: '#4ECDC4', fontWeight: '600' }}>← Back</Text>
      </Pressable>
      <Text variant="label" style={{ color: c.mutedText }}>{label}</Text>
    </View>
  );
}

function DetailRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  const { colors: c } = useThemePreference();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
      <Text style={{ fontSize: 18, lineHeight: 22 }}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <Text variant="caption" style={{ color: c.mutedText, marginBottom: 2 }}>{label}</Text>
        <Text variant="body" style={{ color: c.text, fontWeight: '500' }}>{value}</Text>
      </View>
    </View>
  );
}
