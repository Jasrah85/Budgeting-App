import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../client';
import { categoryKeys } from '../queries/categories';
import type { Category } from '../types/models';

export type CreateCategoryInput = {
  householdId: string;
  parentId?: string | null;
  name: string;
  icon?: string;
  color?: string;
};

export function useCreateCategory() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateCategoryInput): Promise<Category> => {
      const { data, error } = await supabase
        .from('categories')
        .insert({
          household_id: input.householdId,
          parent_id:    input.parentId ?? null,
          name:         input.name,
          icon:         input.icon  ?? '📋',
          color:        input.color ?? '#9ca3af',
          is_default:   false,
        })
        .select('*')
        .single();

      if (error) throw error;

      return {
        id:          data.id,
        householdId: data.household_id,
        parentId:    data.parent_id ?? null,
        name:        data.name,
        icon:        data.icon,
        color:       data.color,
        isDefault:   data.is_default,
        sortOrder:   data.sort_order,
        createdAt:   data.created_at,
      };
    },

    onSuccess: (_data, { householdId }) => {
      qc.invalidateQueries({ queryKey: categoryKeys.list(householdId) });
    },
  });
}
