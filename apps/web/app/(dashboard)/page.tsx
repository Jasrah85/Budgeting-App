import { createClient } from '../../lib/supabase/server';
import { SpendingChart } from '../../components/charts/SpendingChart';
import { formatCurrency } from '../../lib/utils';

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  const { data: budgets } = await supabase
    .from('budgets')
    .select('*, budget_categories(*, categories(*))')
    .eq('user_id', user?.id ?? '')
    .order('created_at', { ascending: false });

  const chartData = (budgets ?? []).map((b) => ({
    name: b.name,
    budget: b.total_amount,
    spent: 0,
  }));

  const totalBudget = (budgets ?? []).reduce((s, b) => s + b.total_amount, 0);

  return (
    <div className="space-y-6 max-w-5xl">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">Overview</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
          <p className="text-sm text-gray-700">Total Budgeted</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-50 mt-1">
            {formatCurrency(totalBudget)}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
          <p className="text-sm text-gray-700">Active Budgets</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-50 mt-1">
            {budgets?.length ?? 0}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
          <p className="text-sm text-gray-700">Total Spent</p>
          <p className="text-2xl font-bold text-violet-600 mt-1">{formatCurrency(0)}</p>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4">
            Budget vs Spending
          </h2>
          <SpendingChart data={chartData} />
        </div>
      )}
    </div>
  );
}
