import { useState } from 'react';
import { View, Alert, KeyboardAvoidingView, Platform, ScrollView, Pressable, ActivityIndicator, Image } from 'react-native';
import { Link } from 'expo-router';
import { signUp } from '@clarity/api/auth';
import { Button, Input, Text } from '@clarity/ui';

import { signInWithGoogle, signInWithApple, appleAuthAvailable } from '../../services/oauthAuth';
import { AppleSignInButton } from '../../components/auth/AppleSignInButton';
import { useThemePreference } from '../../components/providers/ThemeProvider';

export default function SignUpScreen() {
  const { colors: c, isDark } = useThemePreference();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'apple' | null>(null);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const handleSignUp = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    const nextErrors: { email?: string; password?: string } = {};
    if (!isValidEmail(normalizedEmail)) nextErrors.email = 'Enter a valid email address.';
    if (password.length < 8) nextErrors.password = 'Use at least 8 characters.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      setLoading(true);
      const { error } = await signUp(normalizedEmail, password);
      if (error) {
        Alert.alert('Sign Up Failed', error.message);
      } else {
        Alert.alert('Check your email', 'A confirmation link has been sent.');
      }
    } catch (error: any) {
      Alert.alert('Sign Up Failed', error.message ?? 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setOauthLoading('google');
    try {
      const { error } = await signInWithGoogle();
      if (error) Alert.alert('Sign Up Failed', error.message);
    } finally {
      setOauthLoading(null);
    }
  };

  const handleAppleSignIn = async () => {
    setOauthLoading('apple');
    try {
      const { error } = await signInWithApple();
      if (error) Alert.alert('Sign Up Failed', error.message);
    } catch (e: any) {
      if (e?.code !== 'ERR_CANCELED') {
        Alert.alert('Sign Up Failed', e?.message ?? 'Please try again.');
      }
    } finally {
      setOauthLoading(null);
    }
  };

  const anyLoading = loading || oauthLoading !== null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1"
      style={{ backgroundColor: c.page }}
    >
      <ScrollView
        contentContainerClassName="flex-grow justify-center px-6 py-10"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center mb-8">
          <View
            style={{
              width: 92,
              height: 92,
              borderRadius: 28,
              backgroundColor: '#E6FBF9',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 18,
              borderWidth: 1,
              borderColor: '#BCEFEB',
            }}
          >
            <Image
              source={require('../../assets/adaptive-icon.png')}
              style={{ width: 72, height: 72 }}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
          </View>
          <Text variant="label" style={{ color: '#0f766e', fontWeight: '800', letterSpacing: 0.5, marginBottom: 6 }}>
            CLARITY
          </Text>
          <Text variant="h1" style={{ color: c.section, textAlign: 'center' }}>
            Create your account
          </Text>
          <Text variant="body" style={{ color: c.mutedText, marginTop: 8, textAlign: 'center', lineHeight: 22 }}>
            Start tracking bills, due dates, and shared household payments.
          </Text>
        </View>

        <View
          className="gap-4 rounded-2xl p-4"
          style={{ backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 }}
        >
          <Input
            label="Email"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setErrors((current) => ({ ...current, email: undefined }));
            }}
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            error={errors.email}
          />
          <Input
            label="Password"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
            placeholder="Password"
            secureTextEntry
            error={errors.password}
          />
          <Button
            label={loading ? 'Creating account...' : 'Sign up'}
            onPress={handleSignUp}
            disabled={anyLoading}
            fullWidth
          />
        </View>

        {/* Divider */}
        <View className="flex-row items-center gap-3 my-5">
          <View className="flex-1 h-px" style={{ backgroundColor: c.border }} />
          <Text variant="caption" style={{ color: c.mutedText, fontWeight: '600' }}>
            or continue with
          </Text>
          <View className="flex-1 h-px" style={{ backgroundColor: c.border }} />
        </View>

        {/* OAuth buttons */}
        <View className="gap-3">
          <OAuthButton
            label="Continue with Google"
            logo="G"
            logoColor="#4285F4"
            onPress={handleGoogleSignIn}
            loading={oauthLoading === 'google'}
            disabled={anyLoading}
            isDark={isDark}
          />

          {appleAuthAvailable && (
            <AppleSignInButton variant="signUp" onPress={handleAppleSignIn} />
          )}
        </View>

        <View className="mt-6 flex-row items-center justify-center gap-1.5">
          <Text variant="label" style={{ color: c.mutedText }}>
            Already have an account?
          </Text>
          <Link href="/(auth)/sign-in" asChild>
            <Pressable>
              <Text
                variant="label"
                style={{
                  color: c.section,
                  fontWeight: '800',
                  textDecorationLine: 'underline',
                }}
              >
                Sign in
              </Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Sub-components ────────────────────────────────────────────

function OAuthButton({
  label,
  logo,
  logoColor,
  onPress,
  loading,
  disabled,
  isDark,
}: {
  label: string;
  logo: string;
  logoColor: string;
  onPress: () => void;
  loading: boolean;
  disabled: boolean;
  isDark: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        minHeight: 52,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: pressed ? '#4ECDC4' : isDark ? '#334155' : '#cbd5e1',
        backgroundColor: pressed ? (isDark ? '#145c57' : '#E6FBF9') : isDark ? '#111827' : '#ffffff',
        opacity: disabled && !loading ? 0.5 : 1,
        paddingHorizontal: 16,
      })}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#1B2B4B" />
      ) : (
        <>
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 15,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isDark ? '#1f2937' : '#fff',
              borderWidth: 1,
              borderColor: isDark ? '#334155' : '#e5e7eb',
            }}
          >
            <Text style={{ fontSize: 17, fontWeight: '900', color: logoColor }}>{logo}</Text>
          </View>
          <Text
            variant="label"
            style={{
              color: isDark ? '#f9fafb' : '#111827',
              fontWeight: '700',
              flexShrink: 1,
              textAlign: 'center',
            }}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
