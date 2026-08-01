import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import type { ReactNode } from 'react';

import { supabase } from '@clarity/api';
import {
  getPendingInviteToken,
  clearPendingInviteToken,
  setPendingInviteToken,
} from '../../services/pendingInvite';

type AuthContext = {
  session: Session | null;
  loading: boolean;
};

const Context = createContext<AuthContext>({ session: null, loading: true });

export const useAuth = () => useContext(Context);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const previousUserIdRef = useRef<string | null>(null);
  const queryClient = useQueryClient();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      previousUserIdRef.current = data.session?.user.id ?? null;
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      const nextUserId = s?.user.id ?? null;
      if (previousUserIdRef.current !== nextUserId) {
        queryClient.clear();
        previousUserIdRef.current = nextUserId;
      }
      setSession(s);
    });

    return () => subscription.unsubscribe();
  }, [queryClient]);

  useEffect(() => {
    if (loading) return;

    const inAuthGroup     = segments[0] === '(auth)';
    const inInviteRoute   = segments[0] === 'invite';
    const inOAuthCallback = segments[0] === 'auth' && segments[1] === 'callback';

    if (!session && !inAuthGroup && !inOAuthCallback) {
      // If an unauthenticated user lands on the invite screen (e.g. tapped the
      // email link before signing in), save the token so we can return them
      // to the invite screen after they authenticate.
      if (inInviteRoute && segments[1]) {
        setPendingInviteToken(segments[1] as string);
      }
      router.replace('/(auth)/sign-in');
    } else if (session && inAuthGroup) {
      // After sign-in/sign-up, check for a deferred invite and go there first.
      const pendingToken = getPendingInviteToken();
      if (pendingToken) {
        clearPendingInviteToken();
        router.replace(`/invite/${pendingToken}`);
      } else {
        router.replace('/(tabs)');
      }
    }
  }, [session, loading, segments, router]);

  return <Context.Provider value={{ session, loading }}>{children}</Context.Provider>;
}
