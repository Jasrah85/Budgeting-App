-- ============================================================
-- DEV-ONLY: Disable RLS + add debug_jwt() diagnostic RPC
-- ============================================================
-- Context: Auth signs JWTs with ES256, but PostgREST in this project
-- is not correctly validating those JWTs — `auth.uid()` returns NULL
-- on every real request even though the JWT is present and well-formed
-- (verified via [RLS-DEBUG] logs in apps/mobile useCreateHousehold).
--
-- Until that's resolved (likely a Supabase platform issue requiring
-- a project restart or support ticket), RLS is disabled across the
-- public schema so development can continue.
--
-- ⚠️  DO NOT run this on production. Re-enable RLS via the inverse
--     script (`dev_reenable_rls.sql`) before letting any real user in.
-- ============================================================


-- ── Disable RLS on every public table ───────────────────────
ALTER TABLE public.households                DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members         DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_invites         DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories                DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts                  DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills                     DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments                  DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences  DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles                  DISABLE ROW LEVEL SECURITY;


-- ── debug_jwt(): diagnostic RPC for the JWT validation issue ─
--
-- Call from app:    await supabase.rpc('debug_jwt')
--
-- Returns whatever PostgREST passes to Postgres for the current
-- request. If `auth_uid` is NULL but the app log shows a valid JWT
-- was sent, that conclusively proves PostgREST is not validating
-- the ES256 token and gives us evidence for a Supabase support ticket.
--
CREATE OR REPLACE FUNCTION public.debug_jwt()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'auth_uid',         auth.uid(),
    'auth_role',        auth.role(),
    'db_user',          current_user,
    'session_user',     session_user,
    'claim_sub',        current_setting('request.jwt.claim.sub', true),
    'claims_full',      current_setting('request.jwt.claims', true),
    'all_request_settings', (
      SELECT jsonb_object_agg(name, setting)
      FROM pg_settings
      WHERE name LIKE 'request.%'
    )
  );
$$;

GRANT EXECUTE ON FUNCTION public.debug_jwt() TO anon, authenticated;


-- ── Confirmation ────────────────────────────────────────────
DO $$ BEGIN
  RAISE NOTICE 'RLS disabled on 9 public tables.';
  RAISE NOTICE 'debug_jwt() created. Test from the app with: supabase.rpc(''debug_jwt'')';
END $$;
