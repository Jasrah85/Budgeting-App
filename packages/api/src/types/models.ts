// ============================================================
// Clarity — Domain Model Types
// Camel-cased, app-facing types built on top of database row types.
// These are what components and hooks work with directly.
// ============================================================

import type {
  AccountType,
  CurrencyCode,
  HouseholdRole,
  RecurrenceType,
  RecurrenceUnit,
} from './database.types';

// ── Re-export enum types for convenience ─────────────────────
export type { AccountType, CurrencyCode, HouseholdRole, RecurrenceType, RecurrenceUnit };

// ── Profile ──────────────────────────────────────────────────

export type Profile = {
  id: string;
  displayName: string | null;
  avatarUrl: string | null;
  pushToken: string | null;
  currency: CurrencyCode;
  createdAt: string;
  updatedAt: string;
};

// ── Household ────────────────────────────────────────────────

export type Household = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type HouseholdMember = {
  id: string;
  householdId: string;
  userId: string;
  role: HouseholdRole;
  joinedAt: string;
  // Joined from profiles when fetched together
  profile?: Profile;
};

export type HouseholdInvite = {
  id: string;
  householdId: string;
  invitedBy: string;
  email: string;
  token: string;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
};

// ── Category ─────────────────────────────────────────────────

export type Category = {
  id: string;
  householdId: string;
  parentId: string | null;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
  /** Populated when fetched with subcategory expansion */
  subcategories?: Category[];
};

// ── Account ──────────────────────────────────────────────────

export type Account = {
  id: string;
  userId: string;
  householdId: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: CurrencyCode;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

// ── Bill ─────────────────────────────────────────────────────

export type Bill = {
  id: string;
  householdId: string;
  createdBy: string;
  categoryId: string | null;
  accountId: string | null;
  name: string;
  amount: number;
  currency: CurrencyCode;
  notes: string | null;
  logoUrl: string | null;
  /** FALSE = only the creator sees this bill. TRUE = all household members can see it. */
  isShared: boolean;
  recurrenceType: RecurrenceType;
  recurrenceInterval: number | null;
  recurrenceUnit: RecurrenceUnit | null;
  recurrenceEndDate: string | null;
  dueDate: string;
  nextDueDate: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  // Joined relations (present when fetched with select expansion)
  category?: Category;
  account?: Account;
};

/** Bill with computed fields for display. */
export type BillWithStatus = Bill & {
  isOverdue: boolean;
  isDueSoon: boolean;        // due within 7 days
  isPaidThisCycle: boolean;
  lastPayment?: Payment;
};

/** Payload for creating a new bill. */
export type CreateBillInput = {
  householdId: string;
  categoryId?: string | null;
  accountId?: string | null;
  name: string;
  amount: number;
  currency?: CurrencyCode;
  notes?: string | null;
  isShared?: boolean;
  logoUrl?: string | null;
  recurrenceType: RecurrenceType;
  recurrenceInterval?: number | null;
  recurrenceUnit?: RecurrenceUnit | null;
  recurrenceEndDate?: string | null;
  dueDate: string;
};

/** Payload for updating an existing bill. All fields optional. */
export type UpdateBillInput = Partial<Omit<CreateBillInput, 'householdId'>> & {
  isActive?: boolean;
};

// ── Payment ──────────────────────────────────────────────────

export type Payment = {
  id: string;
  billId: string;
  paidBy: string;
  accountId: string | null;
  amountPaid: number;
  paidDate: string;
  /** Which bill occurrence (due_date) this payment covers. */
  dueDate: string;
  notes: string | null;
  createdAt: string;
  // Joined
  paidByProfile?: Profile;
};

export type RecordPaymentInput = {
  billId: string;
  accountId?: string | null;
  amountPaid: number;
  paidDate?: string;
  dueDate: string;
  notes?: string | null;
};

// ── Notification Preferences ─────────────────────────────────

export type NotificationPreference = {
  id: string;
  userId: string;
  billId: string;
  daysBefore: number[];
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

// ── Query filter helpers ──────────────────────────────────────

export type BillsFilter = {
  /** Only return active/inactive bills. Defaults to active only. */
  isActive?: boolean;
  /** Only return shared or private bills. */
  isShared?: boolean;
  categoryId?: string;
  /** ISO date string — return bills due on or after this date. */
  dueDateFrom?: string;
  /** ISO date string — return bills due on or before this date. */
  dueDateTo?: string;
  /** Scope results to a specific household. When omitted, all visible bills are returned. */
  householdId?: string;
};
