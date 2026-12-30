import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AlgorithmCase } from '../types';
import { CaseCard } from '../components/algorithms/CaseCard';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [q, setQ] = React.useState(initialQ);
  const [category, setCategory] = React.useState(searchParams.get('category') || '');
  const [difficulty, setDifficulty] = React.useState(searchParams.get('difficulty') || '');

  React.useEffect(() => {
    setQ(searchParams.get('q') || '');
  }, [searchParams]);

  const queryTerm = searchParams.get('q') || '';

  const { data: results = [], isLoading } = useQuery({
    queryKey: ['search', queryTerm, category, difficulty],
    queryFn: () => {
      const params = new URLSearchParams();
      if (queryTerm) params.set('q', queryTerm);
      if (category) params.set('category', category);
      if (difficulty) params.set('difficulty', difficulty);
      return apiFetch<{ data: AlgorithmCase[] }>(`/search?${params.toString()}`).then((r) => r.data);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (q.trim()) next.q = q.trim();
    if (category) next.category = category;
    if (difficulty) next.difficulty = difficulty;
    setSearchParams(next);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Search Algorithms</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Search by case name, case number (e.g. OLL-21, T-Perm), notation (e.g. R U R&apos;), or tags.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search cases, notation, tags..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          <option value="f2l">F2L</option>
          <option value="oll">OLL</option>
          <option value="pll">PLL</option>
        </select>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        >
          <option value="">All Difficulties</option>
          <option value="BEGINNER">Beginner</option>
          <option value="INTERMEDIATE">Intermediate</option>
          <option value="ADVANCED">Advanced</option>
        </select>
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
        >
          Search
        </button>
      </form>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-sm text-slate-500">
          No matching cases found.
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((c) => (
            <CaseCard key={c.id} item={c} viewMode="list" />
          ))}
        </div>
      )}
    </div>
  );
};
