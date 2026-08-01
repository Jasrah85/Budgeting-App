-- ============================================================
-- Create household under RLS
-- ============================================================
-- Run this in Supabase SQL Editor after the base schema is applied.
-- It lets an authenticated user create exactly one household and become
-- its owner without temporarily disabling row level security.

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
