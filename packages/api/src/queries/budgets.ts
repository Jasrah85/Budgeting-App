// Removed — use queries/bills.ts instead.
// Stubs kept so that mutations/budgets.ts (legacy stub) compiles.
export const budgetKeys = {
  all:    ()               => ['budgets']                   as const,
  byUser: (userId: string) => ['budgets', 'user', userId]   as const,
  byId:   (id: string)     => ['budgets', id]               as const,
};
