import { useQuery } from '@tanstack/react-query';
import { supabase } from '../client';
import type { Household, HouseholdMember, HouseholdInvite, Profile } from '../types/models';
import type { HouseholdRow, HouseholdInviteRow, ProfileRow } from '../types/database.types';

// ── Query key factory ─────────────────────────────────────────

export const householdKeys = {
  all:     ()              => ['households']                          as const,
  detail:  (id: string)    => ['households', id]                     as const,
  members: (id: string)    => ['households', id, 'members']          as const,
  invites: (id: string)    => ['households', id, 'invites']          as const,
};

// ── Row → Model mappers ───────────────────────────────────────

function mapProfileRow(row: ProfileRow): Profile {
  return {
    id:          row.id,
    displayName: row.display_name,
    avatarUrl:   row.avatar_url,
    pushToken:   row.push_token,
    currency:    row.currency,
    createdAt:   row.created_at,
    updatedAt:   row.updated_at,
  };
}

function mapHouseholdRow(row: HouseholdRow): Household {
  return {
    id:        row.id,
    name:      row.name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapInviteRow(row: HouseholdInviteRow): HouseholdInvite {
  return {
    id:          row.id,
    householdId: row.household_id,
    invitedBy:   row.invited_by,
    email:       row.email,
    token:       row.token,
    expiresAt:   row.expires_at,
    acceptedAt:  row.accepted_at,
    createdAt:   row.created_at,
  };
}

// ── Hooks ─────────────────────────────────────────────────────

/** Returns all households the current user belongs to, ordered by joined_at. */
export function useHouseholds() {
  return useQuery({
    queryKey: householdKeys.all(),
    queryFn:  async (): Promise<Household[]> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: memberships, error: membershipError } = await supabase
        .from('household_members')
        .select('household_id')
        .eq('user_id', user.id)
        .order('joined_at', { ascending: true });
      if (membershipError) throw membershipError;
      if (!memberships || memberships.length === 0) return [];

      const ids = memberships.map((m) => m.household_id);

      const { data, error } = await supabase
        .from('households')
        .select('*')
        .in('id', ids);
      if (error) throw error;

      // Preserve joined_at order
      const rowMap = new Map((data ?? []).map((h) => [h.id, h]));
      return ids.map((id) => rowMap.get(id)).filter(Boolean).map(mapHouseholdRow);
    },
    staleTime: 5 * 60_000,
  });
}

/** Returns a single household by ID. */
export function useHousehold(id: string) {
  return useQuery({
    queryKey: householdKeys.detail(id),
    queryFn:  async (): Promise<Household | null> => {
      const { data, error } = await supabase
        .from('households')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data ? mapHouseholdRow(data) : null;
    },
    enabled:   !!id,
    staleTime: 5 * 60_000,
  });
}

/** Members of a specific household, with profiles joined. */
export function useHouseholdMembers(householdId: string) {
  return useQuery({
    queryKey: householdKeys.members(householdId),
    queryFn:  async (): Promise<HouseholdMember[]> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      // Fetch members and profiles in parallel.
      const [{ data: members, error: memberErr }, { data: profiles, error: profileErr }] =
        await Promise.all([
          supabase
            .from('household_members')
            .select('*')
            .eq('household_id', householdId)
            .order('joined_at', { ascending: true }),
          supabase
            .from('profiles')
            .select('*'),
        ]);

      if (memberErr) throw memberErr;
      if (profileErr) throw profileErr;
      if (!members || members.length === 0) return [];

      const userIds = members.map((m) => m.user_id);
      const profileMap = new Map(
        (profiles ?? []).filter((p) => userIds.includes(p.id)).map((p) => [p.id, p]),
      );

      return members.map((m) => ({
        id:          m.id,
        householdId: m.household_id,
        userId:      m.user_id,
        role:        m.role,
        joinedAt:    m.joined_at,
        profile:     profileMap.has(m.user_id)
                       ? mapProfileRow(profileMap.get(m.user_id)!)
                       : undefined,
      }));
    },
    enabled:   !!householdId,
    staleTime: 60_000,
  });
}

// ── Invite details (by token, for the accept screen) ─────────

export type InviteDetails = {
  id: string;
  token: string;
  email: string;
  householdId: string;
  householdName: string;
  expiresAt: string;
  acceptedAt: string | null;
};

export function useInviteByToken(token: string) {
  return useQuery({
    queryKey: ['invite', 'token', token] as const,
    queryFn: async (): Promise<InviteDetails | null> => {
      const { data: invite, error: inviteErr } = await supabase
        .from('household_invites')
        .select('*')
        .eq('token', token)
        .maybeSingle();

      if (inviteErr) throw inviteErr;
      if (!invite) return null;

      const { data: household } = await supabase
        .from('households')
        .select('name')
        .eq('id', invite.household_id)
        .maybeSingle();

      return {
        id:            invite.id,
        token:         invite.token,
        email:         invite.email,
        householdId:   invite.household_id,
        householdName: household?.name ?? 'Unknown Household',
        expiresAt:     invite.expires_at,
        acceptedAt:    invite.accepted_at,
      };
    },
    enabled:   !!token,
    staleTime: 30_000,
    retry:     false,
  });
}

/** Pending invites for a household (owner only via RLS). */
export function useHouseholdInvites(householdId: string) {
  return useQuery({
    queryKey: householdKeys.invites(householdId),
    queryFn:  async (): Promise<HouseholdInvite[]> => {
      const { data, error } = await supabase
        .from('household_invites')
        .select('*')
        .eq('household_id', householdId)
        .is('accepted_at', null)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []).map(mapInviteRow);
    },
    enabled:   !!householdId,
    staleTime: 30_000,
  });
}
