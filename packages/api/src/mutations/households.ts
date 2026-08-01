import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../client';
import { householdKeys } from '../queries/households';
import { categoryKeys } from '../queries/categories';
import type { Household } from '../types/models';

// ── Default category hierarchy seeded for every new household ─

type ParentSeed = {
  name: string;
  icon: string;
  color: string;
  sort_order: number;
  children: Array<{ name: string; icon: string; sort_order: number }>;
};

const CATEGORY_HIERARCHY: ParentSeed[] = [
  {
    name: 'Housing', icon: '🏠', color: '#1B2B4B', sort_order: 1,
    children: [
      { name: 'Rent',        icon: '🔑', sort_order: 1 },
      { name: 'Mortgage',    icon: '🏦', sort_order: 2 },
      { name: 'HOA',         icon: '🏘️', sort_order: 3 },
      { name: 'Storage',     icon: '📦', sort_order: 4 },
    ],
  },
  {
    name: 'Utilities', icon: '⚡', color: '#f59e0b', sort_order: 2,
    children: [
      { name: 'Electric',    icon: '💡', sort_order: 1 },
      { name: 'Gas',         icon: '🔥', sort_order: 2 },
      { name: 'Water',       icon: '💧', sort_order: 3 },
      { name: 'Trash',       icon: '🗑️', sort_order: 4 },
    ],
  },
  {
    name: 'Internet & Phone', icon: '📱', color: '#0ea5e9', sort_order: 3,
    children: [
      { name: 'Home Internet', icon: '📡', sort_order: 1 },
      { name: 'Cell / Mobile', icon: '📲', sort_order: 2 },
      { name: 'Landline',      icon: '☎️', sort_order: 3 },
    ],
  },
  {
    name: 'Streaming', icon: '📺', color: '#8b5cf6', sort_order: 4,
    children: [
      { name: 'Netflix',          icon: '🎬', sort_order: 1 },
      { name: 'Hulu',             icon: '📺', sort_order: 2 },
      { name: 'Disney+',          icon: '🎠', sort_order: 3 },
      { name: 'HBO / Max',        icon: '🎭', sort_order: 4 },
      { name: 'Amazon Prime',     icon: '📦', sort_order: 5 },
      { name: 'Apple TV+',        icon: '🍎', sort_order: 6 },
      { name: 'Spotify',          icon: '🎵', sort_order: 7 },
      { name: 'YouTube Premium',  icon: '▶️', sort_order: 8 },
    ],
  },
  {
    name: 'Insurance', icon: '🛡️', color: '#3b82f6', sort_order: 5,
    children: [
      { name: 'Health',    icon: '❤️‍🩹', sort_order: 1 },
      { name: 'Auto',      icon: '🚗', sort_order: 2 },
      { name: 'Home',      icon: '🏠', sort_order: 3 },
      { name: 'Renters',   icon: '🔑', sort_order: 4 },
      { name: 'Life',      icon: '☂️', sort_order: 5 },
      { name: 'Dental',    icon: '🦷', sort_order: 6 },
      { name: 'Vision',    icon: '👓', sort_order: 7 },
      { name: 'Pet',       icon: '🐾', sort_order: 8 },
    ],
  },
  {
    name: 'Transport', icon: '🚗', color: '#10b981', sort_order: 6,
    children: [
      { name: 'Car Payment',    icon: '🚘', sort_order: 1 },
      { name: 'Fuel / Gas',     icon: '⛽', sort_order: 2 },
      { name: 'Public Transit', icon: '🚌', sort_order: 3 },
      { name: 'Parking',        icon: '🅿️', sort_order: 4 },
      { name: 'Tolls',          icon: '🛣️', sort_order: 5 },
    ],
  },
  {
    name: 'Healthcare', icon: '❤️', color: '#ef4444', sort_order: 7,
    children: [
      { name: 'Doctor',        icon: '🩺', sort_order: 1 },
      { name: 'Dentist',       icon: '🦷', sort_order: 2 },
      { name: 'Prescriptions', icon: '💊', sort_order: 3 },
      { name: 'Gym / Fitness', icon: '🏋️', sort_order: 4 },
      { name: 'Therapy',       icon: '🧠', sort_order: 5 },
    ],
  },
  {
    name: 'Groceries & Food', icon: '🛒', color: '#84cc16', sort_order: 8,
    children: [
      { name: 'Grocery Store',  icon: '🥦', sort_order: 1 },
      { name: 'Meal Kit',       icon: '🥗', sort_order: 2 },
      { name: 'Food Delivery',  icon: '🛵', sort_order: 3 },
    ],
  },
  {
    name: 'Education', icon: '📚', color: '#6366f1', sort_order: 9,
    children: [
      { name: 'Tuition',        icon: '🎓', sort_order: 1 },
      { name: 'Student Loan',   icon: '🏫', sort_order: 2 },
      { name: 'Online Courses', icon: '💻', sort_order: 3 },
      { name: 'Books',          icon: '📖', sort_order: 4 },
      { name: 'Childcare',      icon: '🧒', sort_order: 5 },
    ],
  },
  {
    name: 'Other', icon: '📋', color: '#9ca3af', sort_order: 10,
    children: [
      { name: 'Subscriptions', icon: '🔄', sort_order: 1 },
      { name: 'Memberships',   icon: '🪪', sort_order: 2 },
      { name: 'Donations',     icon: '💝', sort_order: 3 },
    ],
  },
];

// ── Create a household ────────────────────────────────────────

export function useCreateHousehold() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (name: string = 'Our Household'): Promise<Household> => {
      const { data: household, error: householdError } = await supabase
        .rpc('create_household_for_current_user', { p_name: name });
      if (householdError) throw householdError;

      // Seed default categories — best-effort (non-fatal if it fails)
      try {
        const parentRows = CATEGORY_HIERARCHY.map((cat) => ({
          household_id: household.id,
          name:         cat.name,
          icon:         cat.icon,
          color:        cat.color,
          is_default:   true,
          sort_order:   cat.sort_order,
          parent_id:    null as string | null,
        }));
        const { data: insertedParents } = await supabase
          .from('categories')
          .insert(parentRows)
          .select('id, name');

        if (insertedParents && insertedParents.length > 0) {
          const parentIdMap = new Map(insertedParents.map((p) => [p.name, p.id]));
          const childRows = CATEGORY_HIERARCHY.flatMap((parent) =>
            parent.children.map((child) => ({
              household_id: household.id,
              parent_id:    parentIdMap.get(parent.name) ?? null,
              name:         child.name,
              icon:         child.icon,
              color:        parent.color,
              is_default:   true,
              sort_order:   child.sort_order,
            })),
          );
          await supabase.from('categories').insert(childRows);
        }
      } catch {
        // Missing categories are not fatal.
      }

      return {
        id:        household.id,
        name:      household.name,
        createdAt: household.created_at,
        updatedAt: household.updated_at,
      };
    },

    onSuccess: (household) => {
      qc.invalidateQueries({ queryKey: householdKeys.all() });
      qc.invalidateQueries({ queryKey: categoryKeys.list(household.id) });
    },
  });
}

// ── Invite someone to a household ────────────────────────────

export function useInvitePartner() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ householdId, email }: { householdId: string; email: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('household_invites')
        .insert({
          household_id: householdId,
          invited_by:   user.id,
          email:        email.toLowerCase().trim(),
        })
        .select('*')
        .single();

      if (error) throw error;
      return data;
    },

    onSuccess: (_data, { householdId }) => {
      qc.invalidateQueries({ queryKey: householdKeys.invites(householdId) });
    },
  });
}

// ── Accept an invite (by token) ───────────────────────────────

export function useAcceptInvite() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (token: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: invite, error: findError } = await supabase
        .from('household_invites')
        .select('*')
        .eq('token', token)
        .is('accepted_at', null)
        .gt('expires_at', new Date().toISOString())
        .single();

      if (findError || !invite) throw new Error('Invite not found or expired');

      const { error: acceptError } = await supabase
        .from('household_invites')
        .update({ accepted_at: new Date().toISOString() })
        .eq('id', invite.id);
      if (acceptError) throw acceptError;

      const { error: joinError } = await supabase
        .from('household_members')
        .insert({
          household_id: invite.household_id,
          user_id:      user.id,
          role:         'member',
        });
      if (joinError) throw joinError;

      return invite.household_id as string;
    },

    onSuccess: (householdId) => {
      qc.invalidateQueries({ queryKey: householdKeys.all() });
      qc.invalidateQueries({ queryKey: householdKeys.members(householdId) });
    },
  });
}

// ── Update household name ─────────────────────────────────────

export function useUpdateHousehold() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase
        .from('households')
        .update({ name })
        .eq('id', id);
      if (error) throw error;
    },

    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: householdKeys.all() });
      qc.invalidateQueries({ queryKey: householdKeys.detail(id) });
    },
  });
}
