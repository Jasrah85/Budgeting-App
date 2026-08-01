// Removed — use queries/payments.ts instead.
export const transactionKeys = {
  all:      ()                => ['transactions']                        as const,
  byBudget: (budgetId: string) => ['transactions', 'budget', budgetId]  as const,
  byUser:   (userId: string)   => ['transactions', 'user', userId]      as const,
};
