import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AlgorithmCase } from '../types';
import { CaseCard } from '../components/algorithms/CaseCard';
import { usePreferences } from '../context/PreferencesContext';
import { useAuth } from '../context/AuthContext';

export const FavoritesPage: React.FC = () => {
  const { user } = useAuth();
  const { favoriteCaseIds } = usePreferences();

  const { data: allCases = [], isLoading } = useQuery({
    queryKey: ['cases', 'all-for-favs'],
    queryFn: () => apiFetch<{ data: AlgorithmCase[] }>('/cases?limit=200').then((r) => r.data),
  });

  const favoritedCases = React.useMemo(
    () => allCases.filter((c) => favoriteCaseIds.has(c.id)),
    [allCases, favoriteCaseIds]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Star className="h-6 w-6 text-amber-500 fill-current" />
            Favorited Cases
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {user
              ? 'Synced to your account across devices.'
              : 'Saved locally in this browser. Sign in to sync favorites across devices.'}
          </p>
        </div>
        {!user && (
          <Link
            to="/login"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 self-start"
          >
            Sign in to Sync
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : favoritedCases.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            You haven&apos;t favorited any algorithm cases yet.
          </p>
          <div className="flex justify-center gap-3">
            <Link to="/algorithms/f2l" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
              Browse F2L
            </Link>
            <Link to="/algorithms/oll" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
              Browse OLL
            </Link>
            <Link to="/algorithms/pll" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
              Browse PLL
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {favoritedCases.map((c) => (
            <CaseCard key={c.id} item={c} viewMode="list" />
          ))}
        </div>
      )}
    </div>
  );
};
