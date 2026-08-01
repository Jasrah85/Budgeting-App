-- ============================================================
-- CLARITY — Supabase PostgreSQL Schema
-- Step 0.2 | Phase 0 Foundation
-- Paste this entire file into: Supabase Dashboard → SQL Editor → Run
-- ============================================================


-- ── Extensions ───────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";


-- ── Enums ────────────────────────────────────────────────────

CREATE TYPE public.recurrence_type AS ENUM (
  'one_time',
  'daily',
  'weekly',
  'bi_weekly',
  'monthly',
  'quarterly',
  'yearly',
  'custom'        -- every N days/weeks/months — see recurrence_interval + recurrence_unit
);

CREATE TYPE public.recurrence_unit AS ENUM (
  'days',
  'weeks',
  'months'
);

CREATE TYPE public.account_type AS ENUM (
  'checking',
  'savings',
  'credit',
  'cash'
);

CREATE TYPE public.household_role AS ENUM (
  'owner',        -- created the household, can manage invites
  'member'        -- joined via invite
);

CREATE TYPE public.currency_code AS ENUM (
  'USD', 'EUR', 'GBP', 'CAD', 'AUD',
  'JPY', 'CHF', 'CNY', 'MXN', 'BRL'
);


-- ============================================================
-- TABLES
-- ============================================================

-- ── profiles ─────────────────────────────────────────────────
-- Extends auth.users. Auto-created by trigger on sign-up.
-- Never INSERT here manually; use the trigger.
CREATE TABLE public.profiles (
  id            UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name  TEXT,
  avatar_url    TEXT,
  push_token    TEXT,                           -- Expo push token for notifications
  currency      public.currency_code NOT NULL DEFAULT 'USD',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.profiles IS
  'One-to-one extension of auth.users. Created automatically on signup.';


-- ── households ───────────────────────────────────────────────
-- Max 2 members enforced at application level (and via DB constraint on insert).
CREATE TABLE public.households (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT        NOT NULL DEFAULT 'Our Household',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ── household_members ────────────────────────────────────────
CREATE TABLE public.household_members (
  id            UUID              PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id  UUID              NOT NULL REFERENCES public.households(id)  ON DELETE CASCADE,
  user_id       UUID              NOT NULL REFERENCES auth.users(id)          ON DELETE CASCADE,
  role          public.household_role NOT NULL DEFAULT 'member',
  joined_at     TIMESTAMPTZ       NOT NULL DEFAULT now(),
  UNIQUE (household_id, user_id)
);
COMMENT ON TABLE public.household_members IS
  'Max 2 rows per household_id enforced by trigger below.';


-- ── household_invites ────────────────────────────────────────
CREATE TABLE public.household_invites (
  id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id  UUID        NOT NULL REFERENCES public.households(id)  ON DELETE CASCADE,
  invited_by    UUID        NOT NULL REFERENCES auth.users(id)          ON DELETE CASCADE,
  email         TEXT        NOT NULL,
  token         TEXT        NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '48 hours'),
  accepted_at   TIMESTAMPTZ,                   -- NULL = pending
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ── categories ───────────────────────────────────────────────
CREATE TABLE public.categories (
  id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id  UUID        NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  name          TEXT        NOT NULL,
  icon          TEXT        NOT NULL DEFAULT '📌',   -- emoji or icon-set key
  color         TEXT        NOT NULL DEFAULT '#4ECDC4',
  is_default    BOOLEAN     NOT NULL DEFAULT false,  -- system-seeded, cannot delete
  sort_order    INTEGER     NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (household_id, name)
);


-- ── accounts ─────────────────────────────────────────────────
-- Private to the owning user. balance is manually maintained.
CREATE TABLE public.accounts (
  id            UUID                  PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID                  NOT NULL REFERENCES auth.users(id)       ON DELETE CASCADE,
  household_id  UUID                  NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  name          TEXT                  NOT NULL,
  type          public.account_type   NOT NULL DEFAULT 'checking',
  balance       NUMERIC(12, 2)        NOT NULL DEFAULT 0.00,
  currency      public.currency_code  NOT NULL DEFAULT 'USD',
  is_active     BOOLEAN               NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ           NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ           NOT NULL DEFAULT now(),
  CONSTRAINT positive_balance CHECK (balance >= 0)
);


-- ── bills ────────────────────────────────────────────────────
-- Core entity. Privacy is enforced entirely through is_shared + RLS.
CREATE TABLE public.bills (
  id                    UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id          UUID                    NOT NULL REFERENCES public.households(id)  ON DELETE CASCADE,
  created_by            UUID                    NOT NULL REFERENCES auth.users(id),
  category_id           UUID                    REFERENCES public.categories(id)           ON DELETE SET NULL,
  account_id            UUID                    REFERENCES public.accounts(id)             ON DELETE SET NULL,

  -- Core fields
  name                  TEXT                    NOT NULL,
  amount                NUMERIC(12, 2)          NOT NULL,
  currency              public.currency_code    NOT NULL DEFAULT 'USD',
  notes                 TEXT,
  logo_url              TEXT,

  -- Privacy: FALSE = only creator sees it; TRUE = all household members see it
  is_shared             BOOLEAN                 NOT NULL DEFAULT false,

  -- Recurrence
  recurrence_type       public.recurrence_type  NOT NULL DEFAULT 'one_time',
  recurrence_interval   INTEGER,                          -- used only when type = 'custom'
  recurrence_unit       public.recurrence_unit,           -- used only when type = 'custom'
  recurrence_end_date   DATE,                             -- NULL = recur forever

  -- Dates
  due_date              DATE                    NOT NULL, -- first/only occurrence
  next_due_date         DATE,                             -- maintained by app recurrence engine

  is_active             BOOLEAN                 NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ             NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ             NOT NULL DEFAULT now(),

  CONSTRAINT valid_amount        CHECK (amount > 0),
  CONSTRAINT valid_custom_recurrence CHECK (
    recurrence_type != 'custom'
    OR (
      recurrence_interval IS NOT NULL
      AND recurrence_interval > 0
      AND recurrence_unit  IS NOT NULL
    )
  )
);
COMMENT ON COLUMN public.bills.is_shared IS
  'FALSE = private to creator only. TRUE = visible to all household members. Enforced by RLS.';


-- ── payments ─────────────────────────────────────────────────
-- Records when a bill occurrence was actually paid.
CREATE TABLE public.payments (
  id            UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
  bill_id       UUID            NOT NULL REFERENCES public.bills(id)    ON DELETE CASCADE,
  paid_by       UUID            NOT NULL REFERENCES auth.users(id),
  account_id    UUID            REFERENCES public.accounts(id)          ON DELETE SET NULL,
  amount_paid   NUMERIC(12, 2)  NOT NULL,
  paid_date     DATE            NOT NULL DEFAULT CURRENT_DATE,
  due_date      DATE            NOT NULL,  -- which bill occurrence this covers
  notes         TEXT,
  created_at    TIMESTAMPTZ     NOT NULL DEFAULT now(),
  CONSTRAINT positive_amount_paid CHECK (amount_paid > 0)
);


-- ── notification_preferences ─────────────────────────────────
CREATE TABLE public.notification_preferences (
  id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID        NOT NULL REFERENCES auth.users(id)   ON DELETE CASCADE,
  bill_id       UUID        NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  days_before   INTEGER[]   NOT NULL DEFAULT '{1,3,7}',  -- remind N days before due date
  is_enabled    BOOLEAN     NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, bill_id)
);


-- ============================================================
-- TRIGGERS & FUNCTIONS
-- ============================================================

-- ── Auto-create profile on signup ────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'display_name',
      split_part(NEW.email, '@', 1)
    )
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();


-- ── Enforce max 2 members per household ──────────────────────
CREATE OR REPLACE FUNCTION public.enforce_household_member_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (
    SELECT COUNT(*) FROM public.household_members
    WHERE household_id = NEW.household_id
  ) >= 2 THEN
    RAISE EXCEPTION 'Household already has the maximum of 2 members.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER check_household_member_limit
  BEFORE INSERT ON public.household_members
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_household_member_limit();


-- ── Auto-update updated_at ───────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE TRIGGER set_households_updated_at
  BEFORE UPDATE ON public.households
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE TRIGGER set_accounts_updated_at
  BEFORE UPDATE ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE TRIGGER set_bills_updated_at
  BEFORE UPDATE ON public.bills
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE TRIGGER set_notification_prefs_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ============================================================
-- HELPER FUNCTIONS (used by RLS policies)
-- ============================================================

-- Returns the household_id of the currently authenticated user.
-- SECURITY DEFINER so it bypasses RLS on household_members itself.
CREATE OR REPLACE FUNCTION public.get_my_household_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = public
AS $$
  SELECT household_id
  FROM public.household_members
  WHERE user_id = auth.uid()
  LIMIT 1;
$$;

-- Returns true if two users share a household.
CREATE OR REPLACE FUNCTION public.users_in_same_household(user_a UUID, user_b UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.household_members a
    JOIN public.household_members b
      ON a.household_id = b.household_id
    WHERE a.user_id = user_a
      AND b.user_id = user_b
  );
$$;

-- Creates a household and owner membership in one RLS-safe operation.
-- The app cannot insert a household and then read it before membership exists,
-- so this function bridges that bootstrap step without disabling RLS.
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
  v_existing_household_id UUID;
  v_household public.households%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT household_id
    INTO v_existing_household_id
  FROM public.household_members
  WHERE user_id = v_user_id
  LIMIT 1;

  IF v_existing_household_id IS NOT NULL THEN
    RAISE EXCEPTION 'User already belongs to a household.';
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


-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.profiles                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.households                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_invites         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences  ENABLE ROW LEVEL SECURITY;


-- ── profiles ─────────────────────────────────────────────────
CREATE POLICY "profiles: view own + household members"
  ON public.profiles FOR SELECT
  USING (
    id = auth.uid()
    OR public.users_in_same_household(id, auth.uid())
  );

CREATE POLICY "profiles: update own"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());


-- ── households ───────────────────────────────────────────────
CREATE POLICY "households: view own"
  ON public.households FOR SELECT
  USING (id = public.get_my_household_id());

CREATE POLICY "households: insert (authenticated)"
  ON public.households FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "households: update own"
  ON public.households FOR UPDATE
  USING (id = public.get_my_household_id())
  WITH CHECK (id = public.get_my_household_id());


-- ── household_members ────────────────────────────────────────
CREATE POLICY "household_members: view members of own household"
  ON public.household_members FOR SELECT
  USING (household_id = public.get_my_household_id());

-- Insertion is only via the invite-accept flow (user adds themselves)
CREATE POLICY "household_members: insert self"
  ON public.household_members FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "household_members: delete self (leave household)"
  ON public.household_members FOR DELETE
  USING (user_id = auth.uid());


-- ── household_invites ────────────────────────────────────────
CREATE POLICY "household_invites: view own household invites"
  ON public.household_invites FOR SELECT
  USING (
    invited_by = auth.uid()
    OR household_id = public.get_my_household_id()
  );

CREATE POLICY "household_invites: create for own household"
  ON public.household_invites FOR INSERT
  WITH CHECK (
    invited_by = auth.uid()
    AND household_id = public.get_my_household_id()
  );

CREATE POLICY "household_invites: delete own"
  ON public.household_invites FOR DELETE
  USING (invited_by = auth.uid());


-- ── categories ───────────────────────────────────────────────
CREATE POLICY "categories: household members can view"
  ON public.categories FOR SELECT
  USING (household_id = public.get_my_household_id());

CREATE POLICY "categories: household members can create"
  ON public.categories FOR INSERT
  WITH CHECK (household_id = public.get_my_household_id());

CREATE POLICY "categories: household members can update"
  ON public.categories FOR UPDATE
  USING (household_id = public.get_my_household_id())
  WITH CHECK (household_id = public.get_my_household_id());

-- Cannot delete system defaults
CREATE POLICY "categories: delete non-default"
  ON public.categories FOR DELETE
  USING (
    household_id = public.get_my_household_id()
    AND is_default = false
  );


-- ── accounts ─────────────────────────────────────────────────
-- Accounts are private to their owner — partners never see balances
CREATE POLICY "accounts: owner only"
  ON public.accounts FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND household_id = public.get_my_household_id()
  );


-- ── bills — THE CORE PRIVACY POLICY ──────────────────────────
--
--  is_shared = FALSE → only the creator can see/edit/delete
--  is_shared = TRUE  → all household members can see; only creator can edit/delete
--
CREATE POLICY "bills: select own + shared household bills"
  ON public.bills FOR SELECT
  USING (
    -- Own bill (private or shared)
    created_by = auth.uid()
    OR
    -- Partner's bill, but only if explicitly shared
    (
      is_shared = true
      AND household_id = public.get_my_household_id()
    )
  );

CREATE POLICY "bills: insert into own household"
  ON public.bills FOR INSERT
  WITH CHECK (
    created_by = auth.uid()
    AND household_id = public.get_my_household_id()
  );

-- Only the creator can edit (including toggling is_shared)
CREATE POLICY "bills: update own"
  ON public.bills FOR UPDATE
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "bills: delete own"
  ON public.bills FOR DELETE
  USING (created_by = auth.uid());


-- ── payments ─────────────────────────────────────────────────
-- Visible to the payer, and to household members when the bill is shared
CREATE POLICY "payments: select own + shared bill payments"
  ON public.payments FOR SELECT
  USING (
    paid_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.bills b
      WHERE b.id = payments.bill_id
        AND b.is_shared = true
        AND b.household_id = public.get_my_household_id()
    )
  );

CREATE POLICY "payments: insert own"
  ON public.payments FOR INSERT
  WITH CHECK (paid_by = auth.uid());

CREATE POLICY "payments: update own"
  ON public.payments FOR UPDATE
  USING (paid_by = auth.uid())
  WITH CHECK (paid_by = auth.uid());

CREATE POLICY "payments: delete own"
  ON public.payments FOR DELETE
  USING (paid_by = auth.uid());


-- ── notification_preferences ─────────────────────────────────
CREATE POLICY "notification_preferences: own only"
  ON public.notification_preferences FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());


-- ============================================================
-- INDEXES
-- ============================================================

-- household_members — used by get_my_household_id() on every request
CREATE INDEX idx_hm_user_id       ON public.household_members (user_id);
CREATE INDEX idx_hm_household_id  ON public.household_members (household_id);

-- bills — most-queried table
CREATE INDEX idx_bills_household          ON public.bills (household_id);
CREATE INDEX idx_bills_created_by         ON public.bills (created_by);
CREATE INDEX idx_bills_due_date           ON public.bills (due_date);
CREATE INDEX idx_bills_next_due_date      ON public.bills (next_due_date);
CREATE INDEX idx_bills_category           ON public.bills (category_id);
CREATE INDEX idx_bills_account            ON public.bills (account_id);
-- Composite: the exact access pattern used by the dashboard query
CREATE INDEX idx_bills_household_shared   ON public.bills (household_id, is_shared);
-- Partial: only active bills (skips soft-deleted rows)
CREATE INDEX idx_bills_active             ON public.bills (household_id, next_due_date)
  WHERE is_active = true;

-- payments
CREATE INDEX idx_payments_bill      ON public.payments (bill_id);
CREATE INDEX idx_payments_paid_by   ON public.payments (paid_by);
CREATE INDEX idx_payments_due_date  ON public.payments (due_date);
CREATE INDEX idx_payments_paid_date ON public.payments (paid_date);

-- categories
CREATE INDEX idx_categories_household ON public.categories (household_id);

-- accounts
CREATE INDEX idx_accounts_user      ON public.accounts (user_id);
CREATE INDEX idx_accounts_household ON public.accounts (household_id);

-- notification_preferences
CREATE INDEX idx_notif_user ON public.notification_preferences (user_id);
CREATE INDEX idx_notif_bill ON public.notification_preferences (bill_id);

-- household_invites
CREATE INDEX idx_invites_token  ON public.household_invites (token);
CREATE INDEX idx_invites_email  ON public.household_invites (email);
CREATE INDEX idx_invites_expiry ON public.household_invites (expires_at)
  WHERE accepted_at IS NULL;  -- only index pending invites


-- ============================================================
-- SEED DATA
-- ============================================================
-- BEFORE RUNNING THIS SECTION:
--   1. Go to Supabase Dashboard → Authentication → Users
--   2. Create two test users:
--        alex@test.com    / password: Test1234!
--        jordan@test.com  / password: Test1234!
--   3. Copy their UUIDs and paste below, replacing the placeholder UUIDs.
--
-- The placeholder UUIDs below will only work if you manually insert
-- matching rows into auth.users (not recommended in production).
-- ============================================================

DO $$
DECLARE
  -- !! Replace with real UUIDs from Supabase Auth → Users !!
  v_user_1    UUID := 'c2023818-4d5b-4f7a-af7b-832c661dde45';  -- alex@test.com
  v_user_2    UUID := 'c514c797-97dc-4ad3-a2bd-2bfad89be5ae';  -- jordan@test.com

  -- Fixed IDs so seed is idempotent
  v_household      UUID := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  v_cat_housing    UUID := 'cccc0001-0000-0000-0000-000000000000';
  v_cat_util       UUID := 'cccc0002-0000-0000-0000-000000000000';
  v_cat_subs       UUID := 'cccc0003-0000-0000-0000-000000000000';
  v_cat_transport  UUID := 'cccc0004-0000-0000-0000-000000000000';
  v_cat_insurance  UUID := 'cccc0005-0000-0000-0000-000000000000';
  v_cat_groceries  UUID := 'cccc0006-0000-0000-0000-000000000000';
  v_cat_health     UUID := 'cccc0007-0000-0000-0000-000000000000';
  v_cat_other      UUID := 'cccc0008-0000-0000-0000-000000000000';
  v_acct_1         UUID := 'eeee0001-0000-0000-0000-000000000000';
  v_acct_2         UUID := 'eeee0002-0000-0000-0000-000000000000';
  v_rent_bill_id   UUID;
BEGIN

  -- Profiles (trigger normally handles this on signup)
  INSERT INTO public.profiles (id, display_name, currency)
  VALUES
    (v_user_1, 'Alex',   'USD'),
    (v_user_2, 'Jordan', 'USD')
  ON CONFLICT (id) DO UPDATE
    SET display_name = EXCLUDED.display_name;

  -- Household
  INSERT INTO public.households (id, name)
  VALUES (v_household, 'Our Home')
  ON CONFLICT DO NOTHING;

  -- Members (trigger guards against > 2)
  INSERT INTO public.household_members (household_id, user_id, role)
  VALUES
    (v_household, v_user_1, 'owner'),
    (v_household, v_user_2, 'member')
  ON CONFLICT (household_id, user_id) DO NOTHING;

  -- Default categories (8, scoped to this household)
  INSERT INTO public.categories (id, household_id, name, icon, color, is_default, sort_order)
  VALUES
    (v_cat_housing,   v_household, 'Housing',       '🏠', '#1B2B4B', true, 1),
    (v_cat_util,      v_household, 'Utilities',     '⚡', '#4ECDC4', true, 2),
    (v_cat_subs,      v_household, 'Subscriptions', '📱', '#F7B731', true, 3),
    (v_cat_transport, v_household, 'Transport',     '🚗', '#FC5C65', true, 4),
    (v_cat_insurance, v_household, 'Insurance',     '🛡️', '#45AAF2', true, 5),
    (v_cat_groceries, v_household, 'Groceries',     '🛒', '#26DE81', true, 6),
    (v_cat_health,    v_household, 'Health',        '💊', '#FD9644', true, 7),
    (v_cat_other,     v_household, 'Other',         '📌', '#A29BFE', true, 8)
  ON CONFLICT (household_id, name) DO NOTHING;

  -- Accounts (private to each user)
  INSERT INTO public.accounts (id, user_id, household_id, name, type, balance)
  VALUES
    (v_acct_1, v_user_1, v_household, 'Alex Checking',    'checking', 3240.50),
    (v_acct_2, v_user_2, v_household, 'Jordan Checking',  'checking', 1875.00)
  ON CONFLICT DO NOTHING;

  -- ── 10 Bills ────────────────────────────────────────────────
  -- 6 shared (both members see), 3 private (creator only), 1 one-time shared
  INSERT INTO public.bills (
    household_id, created_by, category_id, account_id,
    name, amount, currency, notes,
    is_shared, recurrence_type,
    due_date, next_due_date, is_active
  ) VALUES

    -- SHARED recurring bills
    (v_household, v_user_1, v_cat_housing, v_acct_1,
     'Rent', 2100.00, 'USD', 'Due first of every month',
     true, 'monthly',
     '2026-06-01', '2026-06-01', true),

    (v_household, v_user_1, v_cat_util, v_acct_1,
     'Electric', 85.00, 'USD', null,
     true, 'monthly',
     '2026-05-22', '2026-05-22', true),

    (v_household, v_user_2, v_cat_util, v_acct_2,
     'Internet', 79.99, 'USD', 'Fiber — 500 Mbps',
     true, 'monthly',
     '2026-05-18', '2026-05-18', true),

    (v_household, v_user_1, v_cat_subs, v_acct_1,
     'Netflix', 22.99, 'USD', 'Standard plan',
     true, 'monthly',
     '2026-05-25', '2026-05-25', true),

    (v_household, v_user_2, v_cat_subs, v_acct_2,
     'Spotify Family', 16.99, 'USD', null,
     true, 'monthly',
     '2026-05-20', '2026-05-20', true),

    (v_household, v_user_1, v_cat_insurance, v_acct_1,
     'Renters Insurance', 18.50, 'USD', null,
     true, 'monthly',
     '2026-05-28', '2026-05-28', true),

    -- PRIVATE bills (only creator sees — enforced by RLS)
    (v_household, v_user_1, v_cat_transport, v_acct_1,
     'Car Payment', 385.00, 'USD', 'Auto loan',
     false, 'monthly',
     '2026-05-15', '2026-06-15', true),

    (v_household, v_user_1, v_cat_subs, v_acct_1,
     'Gym Membership', 45.00, 'USD', null,
     false, 'monthly',
     '2026-05-10', '2026-06-10', true),

    (v_household, v_user_2, v_cat_subs, v_acct_2,
     'Adobe Creative Cloud', 54.99, 'USD', 'Work subscription',
     false, 'monthly',
     '2026-05-23', '2026-05-23', true),

    -- ONE-TIME shared bill
    (v_household, v_user_1, v_cat_housing, v_acct_1,
     'Security Deposit Top-Up', 500.00, 'USD', 'One-time landlord payment',
     true, 'one_time',
     '2026-05-30', null, true);

  -- ── Sample payment (May rent already paid) ───────────────────
  SELECT id INTO v_rent_bill_id
  FROM public.bills
  WHERE household_id = v_household AND name = 'Rent'
  LIMIT 1;

  IF v_rent_bill_id IS NOT NULL THEN
    INSERT INTO public.payments (bill_id, paid_by, account_id, amount_paid, paid_date, due_date, notes)
    VALUES (v_rent_bill_id, v_user_1, v_acct_1, 2100.00, '2026-05-01', '2026-05-01', 'May rent — paid on time')
    ON CONFLICT DO NOTHING;
  END IF;

  -- ── Default notification prefs for shared bills ──────────────
  -- Alex: 1/3/7-day reminders on all shared bills
  INSERT INTO public.notification_preferences (user_id, bill_id, days_before)
  SELECT v_user_1, id, ARRAY[1, 3, 7]
  FROM public.bills
  WHERE household_id = v_household AND is_shared = true
  ON CONFLICT (user_id, bill_id) DO NOTHING;

  -- Jordan: 1/3-day reminders on all shared bills
  INSERT INTO public.notification_preferences (user_id, bill_id, days_before)
  SELECT v_user_2, id, ARRAY[1, 3]
  FROM public.bills
  WHERE household_id = v_household AND is_shared = true
  ON CONFLICT (user_id, bill_id) DO NOTHING;

  RAISE NOTICE 'Seed complete. Household: %, Users: % + %', v_household, v_user_1, v_user_2;

END $$;
