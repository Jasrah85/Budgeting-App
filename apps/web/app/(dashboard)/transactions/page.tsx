import { createClient } from '../../../lib/supabase/server';
import { formatCurrency, formatDate } from '../../../lib/utils';

export default async function TransactionsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: transactions } = await supabase
    .from('transactions')
    .select('*, categories(*), budgets(name)')
    .eq('user_id', user?.id ?? '')
    .order('date', { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">Transactions</h1>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
        <ul className="divide-y divide-gray-100 dark:divide-gray-700">
          {transactions?.map((tx) => (
            <li key={tx.id} className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-sm font-medium">{tx.description}</p>
                <p className="text-xs text-gray-700">{formatDate(tx.date)}</p>
              </div>
              <span className={`text-sm font-semibold ${tx.type === 'expense' ? 'text-red-500' : 'text-green-600'}`}>
                {tx.type === 'expense' ? '-' : '+'}{formatCurrency(tx.amount)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
