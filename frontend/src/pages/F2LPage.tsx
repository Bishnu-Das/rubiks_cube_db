import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { LayoutGrid, List, Filter } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AlgorithmCase } from '../types';
import { CaseCard } from '../components/algorithms/CaseCard';
import { usePreferences } from '../context/PreferencesContext';

type F2LFilter = 'all' | 'basic' | 'advanced' | 'easy' | 'few-moves' | 'few-rotations' | 'favorites';
type F2LGroupKey =
  | 'all'
  | 'basic-insert'
  | 'u-separated'
  | 'u-connected'
  | 'corner-in-slot'
  | 'edge-in-slot'
  | 'both-in-slot';

interface F2LGroupDef {
  key: Exclude<F2LGroupKey, 'all'>;
  title: string;
  description: string;
  match: (c: AlgorithmCase) => boolean;
}

const F2L_GROUPS: F2LGroupDef[] = [
  {
    key: 'basic-insert',
    title: '1. Basic Inserts',
    description: 'Direct 3–4 move insertions into the Front-Right (FR) slot.',
    match: (c) => ['F2L-1', 'F2L-2', 'F2L-3', 'F2L-4'].includes(c.caseNumber),
  },
  {
    key: 'u-separated',
    title: '2. Separated in U Layer',
    description: 'Corner and edge both in the U layer, not touching (White-Side & White-Up).',
    match: (c) =>
      [
        'F2L-5',
        'F2L-6',
        'F2L-7',
        'F2L-8',
        'F2L-9',
        'F2L-10',
        'F2L-17',
        'F2L-18',
        'F2L-19',
        'F2L-20',
        'F2L-21',
        'F2L-22',
      ].includes(c.caseNumber),
  },
  {
    key: 'u-connected',
    title: '3. Connected in U Layer',
    description: 'Corner and edge touching or misaligned in the U layer.',
    match: (c) =>
      ['F2L-11', 'F2L-12', 'F2L-13', 'F2L-14', 'F2L-15', 'F2L-16', 'F2L-23', 'F2L-24'].includes(c.caseNumber),
  },
  {
    key: 'corner-in-slot',
    title: '4. Corner in Slot, Edge in U',
    description: 'Corner solved or twisted in DFR with the edge in the U layer.',
    match: (c) => ['F2L-25', 'F2L-26', 'F2L-27', 'F2L-28', 'F2L-29', 'F2L-30'].includes(c.caseNumber),
  },
  {
    key: 'edge-in-slot',
    title: '5. Edge in Slot, Corner in U',
    description: 'Edge solved or flipped in FR with the corner in the U layer.',
    match: (c) => ['F2L-31', 'F2L-32', 'F2L-33', 'F2L-34', 'F2L-35', 'F2L-36'].includes(c.caseNumber),
  },
  {
    key: 'both-in-slot',
    title: '6. Both Pieces in Slot',
    description: 'Both corner and edge trapped in the FR slot.',
    match: (c) => ['F2L-37', 'F2L-38', 'F2L-39', 'F2L-40', 'F2L-41'].includes(c.caseNumber),
  },
];

export const F2LPage: React.FC = () => {
  const { favoriteCaseIds } = usePreferences();
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('list');
  const [filter, setFilter] = React.useState<F2LFilter>('all');
  const [groupFilter, setGroupFilter] = React.useState<F2LGroupKey>('all');

  const { data: cases = [], isLoading } = useQuery({
    queryKey: ['cases', 'f2l'],
    queryFn: () =>
      apiFetch<{ data: AlgorithmCase[] }>('/cases?category=f2l&limit=200').then((r) => r.data),
  });

  const filtered = React.useMemo(() => {
    return cases.filter((c) => {
      if (filter === 'basic' && c.subcategory.slug !== 'f2l-basic') return false;
      if (filter === 'advanced' && c.subcategory.slug !== 'f2l-advanced') return false;
      if (filter === 'easy' && c.difficulty !== 'BEGINNER') return false;
      if (filter === 'few-moves' && !c.algorithms.some((a) => a.moveCount <= 7)) return false;
      if (filter === 'few-rotations' && !c.algorithms.some((a) => a.rotationCount === 0)) return false;
      if (filter === 'favorites' && !favoriteCaseIds.has(c.id)) return false;
      if (groupFilter !== 'all') {
        const g = F2L_GROUPS.find((grp) => grp.key === groupFilter);
        if (g && !g.match(c)) return false;
      }
      return true;
    });
  }, [cases, filter, groupFilter, favoriteCaseIds]);

  const groupedSections = React.useMemo(() => {
    return F2L_GROUPS.map((grp) => ({
      ...grp,
      items: filtered.filter(grp.match),
    })).filter((grp) => grp.items.length > 0);
  }, [filtered]);

  const filterButtons: Array<{ key: F2LFilter; label: string }> = [
    { key: 'all', label: 'All Cases' },
    { key: 'basic', label: 'Basic F2L' },
    { key: 'advanced', label: 'Advanced F2L' },
    { key: 'easy', label: 'Easy Algorithms' },
    { key: 'few-moves', label: 'Fewer Moves (≤7)' },
    { key: 'few-rotations', label: 'Rotationless (0 rot)' },
    { key: 'favorites', label: 'Favorited' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            F2L — First Two Layers
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Standard F2L corner-edge pairing cases for the Front-Right (FR) slot.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 self-start">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              viewMode === 'list'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <List className="h-3.5 w-3.5" /> List
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
          <Filter className="h-3.5 w-3.5" /> Filter:
        </span>
        {filterButtons.map((btn) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => setFilter(btn.key)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              filter === btn.key
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {btn.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-500">{filtered.length} cases</span>
      </div>

      {/* Group Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 mr-1">Group:</span>
        <button
          type="button"
          onClick={() => setGroupFilter('all')}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
            groupFilter === 'all'
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          All Groups
        </button>
        {F2L_GROUPS.map((grp) => (
          <button
            key={grp.key}
            type="button"
            onClick={() => setGroupFilter(grp.key)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              groupFilter === grp.key
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {grp.title}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : groupedSections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-sm text-slate-500">
          No F2L cases match the selected filter.
        </div>
      ) : (
        <div className="space-y-10">
          {groupedSections.map((section) => (
            <section key={section.key} className="space-y-4">
              <div className="flex items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">{section.title}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{section.description}</p>
                </div>
                <span className="text-xs font-medium text-slate-500">{section.items.length} cases</span>
              </div>

              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {section.items.map((c) => (
                    <CaseCard key={c.id} item={c} viewMode="grid" />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {section.items.map((c) => (
                    <CaseCard key={c.id} item={c} viewMode="list" />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
