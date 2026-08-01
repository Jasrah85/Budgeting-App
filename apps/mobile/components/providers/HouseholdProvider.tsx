import { createContext, useContext, useEffect } from 'react';
import type { ReactNode } from 'react';

import {
  useHouseholds,
  useHouseholdMembers,
  useBillsStream,
} from '@clarity/api';
import type { Household, HouseholdMember } from '@clarity/api';

import { useAuth } from './AuthProvider';
import { useHouseholdStore } from '../../stores/householdStore';

// ── Context type ──────────────────────────────────────────────

type HouseholdContextValue = {
  /** All households the user belongs to. */
  households:          Household[];
  /** The household currently selected for viewing. */
  activeHousehold:     Household | null;
  activeHouseholdId:   string | null;
  /** Alias for activeHouseholdId — keeps existing screens working. */
  householdId:         string | null;
  /** Members of the active household. */
  members:             HouseholdMember[];
  isLoading:           boolean;
  hasHouseholds:       boolean;
  /** Switch the active household. */
  setActiveHouseholdId: (id: string) => void;
};

const Context = createContext<HouseholdContextValue>({
  households:           [],
  activeHousehold:      null,
  activeHouseholdId:    null,
  householdId:          null,
  members:              [],
  isLoading:            true,
  hasHouseholds:        false,
  setActiveHouseholdId: () => {},
});

export const useHouseholdContext = () => useContext(Context);

// ── Provider ──────────────────────────────────────────────────

export function HouseholdProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();

  const { activeHouseholdId, setActiveHouseholdId } = useHouseholdStore();

  const {
    data: households = [],
    isLoading: householdsLoading,
  } = useHouseholds();

  // Auto-select the first household when none is active or the active one
  // was deleted / the user has no households yet.
  useEffect(() => {
    if (householdsLoading) return;
    if (households.length === 0) {
      if (activeHouseholdId !== null) setActiveHouseholdId(null as unknown as string);
      return;
    }
    const stillValid = households.some((h) => h.id === activeHouseholdId);
    if (!stillValid) {
      setActiveHouseholdId(households[0]!.id);
    }
  }, [households, householdsLoading]);

  const activeHousehold = households.find((h) => h.id === activeHouseholdId) ?? null;

  const {
    data: members = [],
    isLoading: membersLoading,
  } = useHouseholdMembers(activeHouseholdId ?? '');

  // Subscribe to realtime bill changes for the active household
  useBillsStream(activeHouseholdId ?? '');

  const isLoading  = !session || householdsLoading || (!!activeHouseholdId && membersLoading);
  const hasHouseholds = !householdsLoading && households.length > 0;

  return (
    <Context.Provider
      value={{
        households,
        activeHousehold,
        activeHouseholdId,
        householdId: activeHouseholdId,
        members,
        isLoading,
        hasHouseholds,
        setActiveHouseholdId,
      }}
    >
      {children}
    </Context.Provider>
  );
}
