import { createClient } from '@supabase/supabase-js';

import type { Database } from './types/database.types';

// ── Client factory ────────────────────────────────────────────
//
// `detectSessionInUrl` MUST be false in React Native.
//
// Without it, the Supabase GoTrue client tries to read a session from
// window.location on every init.  In React Native/Expo there is no
// real location href, so the check finds nothing and silently clears
// the in-memory session — causing every PostgREST request to go out
// without a JWT, making `auth.uid()` NULL and failing RLS policies.

export const createSupabaseClient = (url: string, anonKey: string) =>
  createClient<Database>(url, anonKey, {
    auth: {
      persistSession:     true,
      autoRefreshToken:   true,
      detectSessionInUrl: false,   // ← critical for React Native
    },
  });

const supabaseUrl =
  (typeof process !== 'undefined' && process.env.EXPO_PUBLIC_SUPABASE_URL) ||
  (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_SUPABASE_URL) ||
  '';

const supabaseAnonKey =
  (typeof process !== 'undefined' && process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) ||
  (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
  '';

export const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey);
