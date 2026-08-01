import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { Text } from '@clarity/ui';
import { supabase } from '@clarity/api';

import { completeOAuthSignIn, completeOAuthSignInWithParams } from '../../services/oauthAuth';

export default function OAuthCallbackScreen() {
  const router = useRouter();
  const callbackUrl = Linking.useLinkingURL();
  const searchParams = useLocalSearchParams<Record<string, string | string[]>>();
  const [message, setMessage] = useState('Finishing sign in...');

  useEffect(() => {
    let isMounted = true;

    async function completeSignIn() {
      const params = normalizeSearchParams(searchParams);
      const hasOAuthParams = Boolean(params.code || (params.access_token && params.refresh_token));
      const result = hasOAuthParams
        ? await completeOAuthSignInWithParams(params)
        : callbackUrl
          ? await completeOAuthSignIn(callbackUrl)
          : { error: new Error('Unable to read the sign-in callback.') };

      if (result.error) {
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          router.replace('/(tabs)');
          return;
        }

        if (isMounted) setMessage('Sign in could not be completed.');
        Alert.alert('Sign In Failed', result.error.message);
        router.replace('/(auth)/sign-in');
        return;
      }

      router.replace('/(tabs)');
    }

    completeSignIn();

    return () => {
      isMounted = false;
    };
  }, [callbackUrl, router, searchParams]);

  return (
    <View className="flex-1 items-center justify-center bg-[#F6FAFB] px-6">
      <ActivityIndicator size="large" color="#1B2B4B" />
      <Text variant="body" style={{ color: '#1B2B4B', marginTop: 16, textAlign: 'center' }}>
        {message}
      </Text>
    </View>
  );
}

function normalizeSearchParams(params: Record<string, string | string[]>) {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
}
