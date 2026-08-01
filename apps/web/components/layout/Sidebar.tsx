import Link from 'next/link';

const NAV = [
  { href: '/', label: 'Overview', icon: '🏠' },
  { href: '/budgets', label: 'Budgets', icon: '💰' },
  { href: '/transactions', label: 'Transactions', icon: '📋' },
  { href: '/settings', label: 'Settings', icon: '⚙️' },
];

export function Sidebar() {
  return (
    <aside className="w-64 min-h-screen bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex flex-col">
      <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-700">
        <span className="text-2xl font-bold text-violet-600">Clarity</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(({ href, label, icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-700 dark:text-gray-300
              hover:bg-violet-50 dark:hover:bg-gray-800 hover:text-violet-600 transition-colors"
          >
            <span>{icon}</span>
            <span className="text-sm font-medium">{label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
