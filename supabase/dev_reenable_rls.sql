-- ============================================================
-- DEV → PROD: Re-enable RLS on every public table
-- ============================================================
-- Run this BEFORE allowing real users into the app.
--
-- Prerequisite: confirm via `supabase.rpc('debug_jwt')` that
-- auth.uid() resolves to the signed-in user's UUID on real requests.
-- If it's still NULL, RLS will break every authenticated query —
-- DO NOT run this yet.
-- ============================================================

ALTER TABLE public.households                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_invites         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles                  ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  RAISE NOTICE 'RLS re-enabled on 9 public tables. Existing policies remain in place.';
END $$;
