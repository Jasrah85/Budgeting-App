// Removed — budgets replaced by bills. See mutations/bills.ts
// This file is kept as a stub to avoid import errors in legacy code.
// Delete once all screen references are removed.

import { useMutation } from '@tanstack/react-query';

/** @deprecated Use useCreateBill instead */
export const useCreateBudget = () => useMutation({ mutationFn: async () => { throw new Error('Removed'); } });
/** @deprecated Use useUpdateBill instead */
export const useUpdateBudget = () => useMutation({ mutationFn: async () => { throw new Error('Removed'); } });
/** @deprecated Use useDeleteBill instead */
export const useDeleteBudget = () => useMutation({ mutationFn: async () => { throw new Error('Removed'); } });
