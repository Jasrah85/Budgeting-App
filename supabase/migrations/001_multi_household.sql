-- ============================================================
-- Migration 001 — Multi-household support
--
-- Run in: Supabase Dashboard → SQL Editor → Run
--
-- Changes:
--   1. Drop the 2-member limit trigger + function
--   2. Replace get_my_household_id() scalar with
--      get_my_household_ids() set-returning function
--   3. Update create_household_for_current_user() to allow
--      users to belong to multiple households
--   4. Drop and recreate all RLS policies that called
--      get_my_household_id()
--   5. Add bill_shares table for cross-household bill visibility
-- ============================================================


-- ── 1. Remove the 2-member limit ────────────────────────────────

DROP TRIGGER IF EXISTS check_household_member_limit ON public.household_members;
DROP FUNCTION IF EXISTS public.enforce_household_member_limit();


-- ── 2. Replace scalar helper with set-returning version ─────────

DROP FUNCTION IF EXISTS public.get_my_household_id() CASCADE;

CREATE OR REPLACE FUNCTION public.get_my_household_ids()
RETURNS UUID[]
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = public
AS $$
  SELECT ARRAY(
    SELECT household_id
    FROM public.household_members
    WHERE user_id = auth.uid()
  );
$$;


-- ── 3. Update RPC to allow multiple households per user ──────────

CREATE OR REPLACE FUNCTION public.create_household_for_current_user(
  p_name TEXT DEFAULT 'Our Household'
)
RETURNS public.households
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_household public.households%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO public.households (name)
  VALUES (COALESCE(NULLIF(BTRIM(p_name), ''), 'Our Household'))
  RETURNING * INTO v_household;

  INSERT INTO public.household_members (household_id, user_id, role)
  VALUES (v_household.id, v_user_id, 'owner');

  RETURN v_household;
END;
$$;

REVOKE ALL ON FUNCTION public.create_household_for_current_user(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_household_for_current_user(TEXT) TO authenticated;


-- ── 4. Add bill_shares table ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.bill_shares (
  id                      UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  bill_id                 UUID        NOT NULL REFERENCES public.bills(id)       ON DELETE CASCADE,
  shared_to_household_id  UUID        NOT NULL REFERENCES public.households(id)  ON DELETE CASCADE,
  shared_by               UUID        NOT NULL REFERENCES auth.users(id),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (bill_id, shared_to_household_id)
);

ALTER TABLE public.bill_shares ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_bill_shares_bill      ON public.bill_shares (bill_id);
CREATE INDEX IF NOT EXISTS idx_bill_shares_household ON public.bill_shares (shared_to_household_id);


-- ── 5. Recreate all RLS policies that used get_my_household_id() ─

-- households
DROP POLICY IF EXISTS "households: view own"   ON public.households;
DROP POLICY IF EXISTS "households: update own" ON public.households;

CREATE POLICY "households: view own"
  ON public.households FOR SELECT
  USING (id = ANY(get_my_household_ids()));

CREATE POLICY "households: update own"
  ON public.households FOR UPDATE
  USING (id = ANY(get_my_household_ids()))
  WITH CHECK (id = ANY(get_my_household_ids()));


-- household_members
DROP POLICY IF EXISTS "household_members: view members of own household" ON public.household_members;

CREATE POLICY "household_members: view members of own household"
  ON public.household_members FOR SELECT
  USING (household_id = ANY(get_my_household_ids()));


-- household_invites
DROP POLICY IF EXISTS "household_invites: view own household invites"  ON public.household_invites;
DROP POLICY IF EXISTS "household_invites: create for own household"    ON public.household_invites;

CREATE POLICY "household_invites: view own household invites"
  ON public.household_invites FOR SELECT
  USING (
    invited_by = auth.uid()
    OR household_id = ANY(get_my_household_ids())
  );

CREATE POLICY "household_invites: create for own household"
  ON public.household_invites FOR INSERT
  WITH CHECK (
    invited_by = auth.uid()
    AND household_id = ANY(get_my_household_ids())
  );


-- categories
DROP POLICY IF EXISTS "categories: household members can view"   ON public.categories;
DROP POLICY IF EXISTS "categories: household members can create" ON public.categories;
DROP POLICY IF EXISTS "categories: household members can update" ON public.categories;
DROP POLICY IF EXISTS "categories: delete non-default"          ON public.categories;

CREATE POLICY "categories: household members can view"
  ON public.categories FOR SELECT
  USING (household_id = ANY(get_my_household_ids()));

CREATE POLICY "categories: household members can create"
  ON public.categories FOR INSERT
  WITH CHECK (household_id = ANY(get_my_household_ids()));

CREATE POLICY "categories: household members can update"
  ON public.categories FOR UPDATE
  USING (household_id = ANY(get_my_household_ids()))
  WITH CHECK (household_id = ANY(get_my_household_ids()));

CREATE POLICY "categories: delete non-default"
  ON public.categories FOR DELETE
  USING (
    household_id = ANY(get_my_household_ids())
    AND is_default = false
  );


-- accounts
DROP POLICY IF EXISTS "accounts: owner only" ON public.accounts;

CREATE POLICY "accounts: owner only"
  ON public.accounts FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND household_id = ANY(get_my_household_ids())
  );


-- bills
DROP POLICY IF EXISTS "bills: select own + shared household bills" ON public.bills;
DROP POLICY IF EXISTS "bills: insert into own household"           ON public.bills;

CREATE POLICY "bills: select own + shared household bills"
  ON public.bills FOR SELECT
  USING (
    -- Creator always sees their own bills
    created_by = auth.uid()
    -- Shared bills in any of the user's own households
    OR (is_shared = true AND household_id = ANY(get_my_household_ids()))
    -- Bills explicitly shared into one of the user's households
    OR (is_shared = true AND EXISTS (
      SELECT 1 FROM public.bill_shares bs
      WHERE bs.bill_id = bills.id
        AND bs.shared_to_household_id = ANY(get_my_household_ids())
    ))
  );

CREATE POLICY "bills: insert into own household"
  ON public.bills FOR INSERT
  WITH CHECK (
    created_by = auth.uid()
    AND household_id = ANY(get_my_household_ids())
  );


-- payments
DROP POLICY IF EXISTS "payments: select own + shared bill payments" ON public.payments;

CREATE POLICY "payments: select own + shared bill payments"
  ON public.payments FOR SELECT
  USING (
    paid_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.bills b
      WHERE b.id = payments.bill_id
        AND b.is_shared = true
        AND (
          b.household_id = ANY(get_my_household_ids())
          OR EXISTS (
            SELECT 1 FROM public.bill_shares bs
            WHERE bs.bill_id = b.id
              AND bs.shared_to_household_id = ANY(get_my_household_ids())
          )
        )
    )
  );


-- bill_shares
-- No reference back to bills here — avoids circular RLS recursion with the bills SELECT policy.
CREATE POLICY "bill_shares: view if member of either household"
  ON public.bill_shares FOR SELECT
  USING (
    shared_to_household_id = ANY(get_my_household_ids())
    OR shared_by = auth.uid()
  );

CREATE POLICY "bill_shares: create if bill owner"
  ON public.bill_shares FOR INSERT
  WITH CHECK (
    shared_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.bills b
      WHERE b.id = bill_shares.bill_id
        AND b.created_by = auth.uid()
    )
  );

CREATE POLICY "bill_shares: delete if bill owner"
  ON public.bill_shares FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.bills b
      WHERE b.id = bill_shares.bill_id
        AND b.created_by = auth.uid()
    )
  );
