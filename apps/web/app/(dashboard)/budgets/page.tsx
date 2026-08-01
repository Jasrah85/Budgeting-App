import Link from 'next/link';

import { createClient } from '../../../lib/supabase/server';
import { formatCurrency, formatDate } from '../../../lib/utils';

export default async function BudgetsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: budgets } = await supabase
    .from('budgets')
    .select('*')
    .eq('user_id', user?.id ?? '')
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Budgets</h1>
        <button className="bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors">
          + New Budget
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {budgets?.map((b) => (
          <Link key={b.id} href={`/budgets/${b.id}`}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
              <h2 className="font-semibold text-gray-900 dark:text-gray-50">{b.name}</h2>
              <p className="text-2xl font-bold text-violet-600 mt-2">
                {formatCurrency(b.total_amount, b.currency)}
              </p>
              <p className="text-xs text-gray-700 mt-1">
                {formatDate(b.start_date)} – {formatDate(b.end_date)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
