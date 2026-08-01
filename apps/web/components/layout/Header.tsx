'use client';

import { signOut } from '@clarity/api/auth';
import { useAuth } from '../providers/AuthProvider';

export function Header() {
  const { session } = useAuth();

  return (
    <header className="h-14 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-6 flex items-center justify-between">
      <div />
      <div className="flex items-center gap-4">
        <span className="text-sm text-gray-700 dark:text-gray-400">
          {session?.user.email}
        </span>
        <button
          onClick={() => signOut()}
          className="text-sm text-red-500 hover:text-red-600 font-medium"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
