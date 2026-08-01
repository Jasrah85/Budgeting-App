import { useQuery } from '@tanstack/react-query';
import { supabase } from '../client';
import type { Category } from '../types/models';
import type { CategoryRow } from '../types/database.types';

// ── Query key factory ─────────────────────────────────────────

export const categoryKeys = {
  all:  ()                      => ['categories']              as const,
  list: (householdId: string)   => ['categories', householdId] as const,
};

// ── Row → Model mapper ────────────────────────────────────────

export function mapCategoryRow(row: CategoryRow): Category {
  return {
    id:          row.id,
    householdId: row.household_id,
    parentId:    row.parent_id ?? null,
    name:        row.name,
    icon:        row.icon,
    color:       row.color,
    isDefault:   row.is_default,
    sortOrder:   row.sort_order,
    createdAt:   row.created_at,
  };
}

// ── Hook ──────────────────────────────────────────────────────

/** All categories for a household, sorted by sort_order then name. */
export function useCategories(householdId: string) {
  return useQuery({
    queryKey: categoryKeys.list(householdId),
    queryFn:  async (): Promise<Category[]> => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('household_id', householdId)
        .order('sort_order', { ascending: true })
        .order('name',       { ascending: true });
      if (error) throw error;
      return (data ?? []).map(mapCategoryRow);
    },
    enabled:   !!householdId,
    staleTime: 5 * 60_000,
  });
}

// ── Derived: parent categories with subcategories nested ──────

/**
 * Returns the same data as useCategories but structured as a tree:
 * parent categories (parentId === null) with a `subcategories` array.
 */
export function useCategoryTree(householdId: string) {
  const query = useCategories(householdId);

  const tree: Category[] = (() => {
    const all = query.data ?? [];
    const parents = all.filter((c) => c.parentId === null);
    return parents.map((parent) => ({
      ...parent,
      subcategories: all
        .filter((c) => c.parentId === parent.id)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
    }));
  })();

  return { ...query, tree };
}
