import { notFound } from 'next/navigation';

import { createClient } from '../../../../lib/supabase/server';
import { formatCurrency } from '../../../../lib/utils';

export default async function BudgetDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();

  const { data: budget } = await supabase
    .from('budgets')
    .select('*, budget_categories(*, categories(*))')
    .eq('id', params.id)
    .single();

  if (!budget) notFound();

  const { data: transactions } = await supabase
    .from('transactions')
    .select('*, categories(*)')
    .eq('budget_id', params.id)
    .order('date', { ascending: false });

  const spent = (transactions ?? []).reduce(
    (s, t) => s + (t.type === 'expense' ? t.amount : 0),
    0,
  );
  const remaining = budget.total_amount - spent;
  const pct = Math.min((spent / Math.max(budget.total_amount, 1)) * 100, 100);

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">{budget.name}</h1>

      <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex justify-between text-sm text-gray-700">
          <span>Spent: {formatCurrency(spent, budget.currency)}</span>
          <span className={remaining < 0 ? 'text-red-500' : 'text-green-600'}>
            {remaining < 0 ? 'Over' : 'Left'}: {formatCurrency(Math.abs(remaining), budget.currency)}
          </span>
        </div>
        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-2 rounded-full ${remaining < 0 ? 'bg-red-500' : 'bg-violet-600'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-sm text-gray-700">
          Total: {formatCurrency(budget.total_amount, budget.currency)}
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="font-semibold">Transactions</h2>
        </div>
        <ul className="divide-y divide-gray-100 dark:divide-gray-700">
          {transactions?.map((tx) => (
            <li key={tx.id} className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-sm font-medium">{tx.description}</p>
                <p className="text-xs text-gray-700">{tx.date}</p>
              </div>
              <span className={`text-sm font-semibold ${tx.type === 'expense' ? 'text-red-500' : 'text-green-600'}`}>
                {tx.type === 'expense' ? '-' : '+'}{formatCurrency(tx.amount, budget.currency)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
