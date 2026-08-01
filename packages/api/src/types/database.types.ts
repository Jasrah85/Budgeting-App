// ============================================================
// Clarity — Supabase Database Types
// Step 0.3 | Matches supabase/schema.sql exactly
// Regenerate after schema changes:
//   npx supabase gen types typescript --project-id ooqngxoacrlmgebbfbsj > packages/api/src/types/database.types.ts
// ============================================================

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

// ── Enum types ───────────────────────────────────────────────

export type RecurrenceType =
  | 'one_time'
  | 'daily'
  | 'weekly'
  | 'bi_weekly'
  | 'monthly'
  | 'quarterly'
  | 'yearly'
  | 'custom';

export type RecurrenceUnit = 'days' | 'weeks' | 'months';

export type AccountType = 'checking' | 'savings' | 'credit' | 'cash';

export type HouseholdRole = 'owner' | 'member';

export type CurrencyCode =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'CAD'
  | 'AUD'
  | 'JPY'
  | 'CHF'
  | 'CNY'
  | 'MXN'
  | 'BRL';

// ── Database interface ────────────────────────────────────────
// IMPORTANT: Every table must include `Relationships: []` so the type
// satisfies @supabase/supabase-js v2's GenericTable constraint.

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          push_token: string | null;
          currency: CurrencyCode;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          push_token?: string | null;
          currency?: CurrencyCode;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          display_name?: string | null;
          avatar_url?: string | null;
          push_token?: string | null;
          currency?: CurrencyCode;
          updated_at?: string;
        };
        Relationships: [];
      };

      households: {
        Row: {
          id: string;
          name: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      household_members: {
        Row: {
          id: string;
          household_id: string;
          user_id: string;
          role: HouseholdRole;
          joined_at: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          user_id: string;
          role?: HouseholdRole;
          joined_at?: string;
        };
        Update: {
          role?: HouseholdRole;
        };
        Relationships: [
          {
            foreignKeyName: 'household_members_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };

      household_invites: {
        Row: {
          id: string;
          household_id: string;
          invited_by: string;
          email: string;
          token: string;
          expires_at: string;
          accepted_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          invited_by: string;
          email: string;
          token?: string;
          expires_at?: string;
          accepted_at?: string | null;
          created_at?: string;
        };
        Update: {
          accepted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'household_invites_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };

      categories: {
        Row: {
          id: string;
          household_id: string;
          parent_id: string | null;
          name: string;
          icon: string;
          color: string;
          is_default: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          parent_id?: string | null;
          name: string;
          icon?: string;
          color?: string;
          is_default?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          parent_id?: string | null;
          name?: string;
          icon?: string;
          color?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'categories_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };

      accounts: {
        Row: {
          id: string;
          user_id: string;
          household_id: string;
          name: string;
          type: AccountType;
          balance: number;
          currency: CurrencyCode;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          household_id: string;
          name: string;
          type?: AccountType;
          balance?: number;
          currency?: CurrencyCode;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          type?: AccountType;
          balance?: number;
          currency?: CurrencyCode;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'accounts_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };

      bills: {
        Row: {
          id: string;
          household_id: string;
          created_by: string;
          category_id: string | null;
          account_id: string | null;
          name: string;
          amount: number;
          currency: CurrencyCode;
          notes: string | null;
          is_shared: boolean;
          logo_url: string | null;
          recurrence_type: RecurrenceType;
          recurrence_interval: number | null;
          recurrence_unit: RecurrenceUnit | null;
          recurrence_end_date: string | null;
          due_date: string;
          next_due_date: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          created_by: string;
          category_id?: string | null;
          account_id?: string | null;
          name: string;
          amount: number;
          currency?: CurrencyCode;
          notes?: string | null;
          is_shared?: boolean;
          logo_url?: string | null;
          recurrence_type?: RecurrenceType;
          recurrence_interval?: number | null;
          recurrence_unit?: RecurrenceUnit | null;
          recurrence_end_date?: string | null;
          due_date: string;
          next_due_date?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string | null;
          account_id?: string | null;
          name?: string;
          amount?: number;
          currency?: CurrencyCode;
          notes?: string | null;
          is_shared?: boolean;
          logo_url?: string | null;
          recurrence_type?: RecurrenceType;
          recurrence_interval?: number | null;
          recurrence_unit?: RecurrenceUnit | null;
          recurrence_end_date?: string | null;
          due_date?: string;
          next_due_date?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'bills_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bills_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };

      payments: {
        Row: {
          id: string;
          bill_id: string;
          paid_by: string;
          account_id: string | null;
          amount_paid: number;
          paid_date: string;
          due_date: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          bill_id: string;
          paid_by: string;
          account_id?: string | null;
          amount_paid: number;
          paid_date?: string;
          due_date: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          account_id?: string | null;
          amount_paid?: number;
          paid_date?: string;
          notes?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_bill_id_fkey';
            columns: ['bill_id'];
            isOneToOne: false;
            referencedRelation: 'bills';
            referencedColumns: ['id'];
          },
        ];
      };

      notification_preferences: {
        Row: {
          id: string;
          user_id: string;
          bill_id: string;
          days_before: number[];
          is_enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          bill_id: string;
          days_before?: number[];
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          days_before?: number[];
          is_enabled?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notification_preferences_bill_id_fkey';
            columns: ['bill_id'];
            isOneToOne: false;
            referencedRelation: 'bills';
            referencedColumns: ['id'];
          },
        ];
      };
    };

    Views: Record<string, never>;

    Functions: {
      create_household_for_current_user: {
        Args: { p_name?: string };
        Returns: Database['public']['Tables']['households']['Row'];
      };
      get_my_household_id: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      users_in_same_household: {
        Args: { user_a: string; user_b: string };
        Returns: boolean;
      };
    };

    Enums: {
      recurrence_type: RecurrenceType;
      recurrence_unit: RecurrenceUnit;
      account_type: AccountType;
      household_role: HouseholdRole;
      currency_code: CurrencyCode;
    };

    CompositeTypes: Record<string, never>;
  };
}

// ── Convenience row-type aliases ─────────────────────────────

export type ProfileRow            = Database['public']['Tables']['profiles']['Row'];
export type HouseholdRow          = Database['public']['Tables']['households']['Row'];
export type HouseholdMemberRow    = Database['public']['Tables']['household_members']['Row'];
export type HouseholdInviteRow    = Database['public']['Tables']['household_invites']['Row'];
export type CategoryRow           = Database['public']['Tables']['categories']['Row'];
export type AccountRow            = Database['public']['Tables']['accounts']['Row'];
export type BillRow               = Database['public']['Tables']['bills']['Row'];
export type PaymentRow            = Database['public']['Tables']['payments']['Row'];
export type NotificationPrefRow   = Database['public']['Tables']['notification_preferences']['Row'];
