'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { ReactNode } from 'react';

import { supabase } from '@clarity/api';

type AuthContext = { session: Session | null; loading: boolean };

const Context = createContext<AuthContext>({ session: null, loading: true });

export const useAuth = () => useContext(Context);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  return <Context.Provider value={{ session, loading }}>{children}</Context.Provider>;
}
