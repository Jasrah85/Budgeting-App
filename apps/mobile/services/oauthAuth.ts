import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import Constants, { ExecutionEnvironment } from 'expo-constants';

import { supabase } from '@clarity/api';

// Required for the auth session result to be delivered back to the app
// when returning from the browser on Android.
WebBrowser.maybeCompleteAuthSession();

const AUTH_CALLBACK_PATH = 'auth/callback';

function getOAuthRedirectUri() {
  const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

  return AuthSession.makeRedirectUri({
    // Expo Go must return through the exp:// host URI. Development and
    // production builds use the Clarity app scheme configured in app.json.
    scheme: isExpoGo ? undefined : 'clarity',
    path: AUTH_CALLBACK_PATH,
    preferLocalhost: false,
  });
}

const REDIRECT_URI = getOAuthRedirectUri();

// Check Metro logs to confirm this exactly matches a Supabase Redirect URL.
if (__DEV__) {
  console.log('[OAuth] Execution environment:', Constants.executionEnvironment);
  console.log('[OAuth] Redirect URI:', REDIRECT_URI);
}

function parseAuthParams(url: string): Record<string, string> {
  const parsed = new URL(url);
  const queryParams = Object.fromEntries(parsed.searchParams.entries());
  const hashParams = Object.fromEntries(new URLSearchParams(parsed.hash.replace(/^#/, '')).entries());
  return { ...queryParams, ...hashParams };
}

export async function completeOAuthSignInWithParams(
  params: Record<string, string | undefined>,
): Promise<{ error: Error | null }> {
  if (params.code) {
    const { error: sessionError } = await supabase.auth.exchangeCodeForSession(params.code);
    return { error: sessionError };
  }

  if (params.access_token && params.refresh_token) {
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    return { error: sessionError };
  }

  return { error: new Error('OAuth sign-in did not return a session.') };
}

export async function completeOAuthSignIn(url: string): Promise<{ error: Error | null }> {
  return completeOAuthSignInWithParams(parseAuthParams(url));
}

export async function signInWithGoogle(): Promise<{ error: Error | null }> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: REDIRECT_URI,
      skipBrowserRedirect: true,
    },
  });

  if (error || !data.url) {
    return { error: error ?? new Error('No OAuth URL returned') };
  }

  if (__DEV__) {
    const urlObj = new URL(data.url);
    console.log('[OAuth] redirect_to sent to Supabase:', urlObj.searchParams.get('redirect_to'));
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, REDIRECT_URI);

  if (__DEV__) {
    console.log('[OAuth] Browser result type:', result.type);
    if (result.type === 'success') console.log('[OAuth] Returned URL:', result.url);
  }

  if (result.type !== 'success') return { error: null };

  const signInResult = await completeOAuthSignIn(result.url);
  if (!signInResult.error) return signInResult;

  const { data: sessionData } = await supabase.auth.getSession();
  return sessionData.session ? { error: null } : signInResult;
}

export const appleAuthAvailable = Platform.OS === 'ios';

export async function signInWithApple(): Promise<{ error: Error | null }> {
  if (Platform.OS !== 'ios') {
    return { error: new Error('Apple Sign In is only available on iOS.') };
  }

  // Platform-guarded require; Metro excludes this path on Android via
  // the platform-specific file (.ios.ts) that calls this function.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const AppleAuthentication = require('expo-apple-authentication') as typeof import('expo-apple-authentication');

  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  });

  if (!credential.identityToken) {
    return { error: new Error('Apple Sign In did not return an identity token.') };
  }

  const { error } = await supabase.auth.signInWithIdToken({
    provider: 'apple',
    token: credential.identityToken,
  });

  return { error };
}
