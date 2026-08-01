// Removed — transactions replaced by payments. See mutations/payments.ts
// This file is kept as a stub to avoid import errors in legacy code.
import { useMutation } from '@tanstack/react-query';

/** @deprecated Use useRecordPayment instead */
export const useCreateTransaction = () => useMutation({ mutationFn: async () => { throw new Error('Removed'); } });
/** @deprecated Use useDeletePayment instead */
export const useDeleteTransaction = () => useMutation({ mutationFn: async () => { throw new Error('Removed'); } });
