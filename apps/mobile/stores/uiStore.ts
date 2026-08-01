import { create } from 'zustand';

type UIStore = {
  /** The bill currently being viewed/edited in the sheet. */
  activeBillId: string | null;
  /** Controls the "Mark as Paid" confirmation sheet. */
  isMarkPaidSheetOpen: boolean;

  setActiveBill: (id: string | null) => void;
  openMarkPaidSheet: (billId: string) => void;
  closeMarkPaidSheet: () => void;
};

export const useUIStore = create<UIStore>((set) => ({
  activeBillId:         null,
  isMarkPaidSheetOpen:  false,

  setActiveBill:      (id)     => set({ activeBillId: id }),
  openMarkPaidSheet:  (billId) => set({ activeBillId: billId, isMarkPaidSheetOpen: true }),
  closeMarkPaidSheet: ()       => set({ isMarkPaidSheetOpen: false }),
}));
