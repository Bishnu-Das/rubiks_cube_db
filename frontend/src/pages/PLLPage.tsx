import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import type { AlgorithmCase } from '../types';
import { CaseCard } from '../components/algorithms/CaseCard';

export const PLLPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'two-look' ? 'two-look' : 'full';
  const [mode, setMode] = React.useState<'two-look' | 'full'>(initialMode);

  const switchMode = (next: 'two-look' | 'full') => {
    setMode(next);
    setSearchParams(next === 'two-look' ? { mode: 'two-look' } : {});
  };

  const { data: cases = [], isLoading } = useQuery({
    queryKey: ['cases', 'pll'],
    queryFn: () =>
      apiFetch<{ data: AlgorithmCase[] }>('/cases?category=pll&limit=200').then((r) => r.data),
  });

  const twoLookCorner = React.useMemo(
    () => cases.filter((c) => c.subcategory.slug === 'pll-two-look-corner' || c.tags.includes('two-look-corner')),
    [cases]
  );
  const twoLookEdge = React.useMemo(
    () => cases.filter((c) => c.subcategory.slug === 'pll-two-look-edge' || c.tags.includes('two-look-edge')),
    [cases]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            PLL — Permutation of the Last Layer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Permute all last-layer corners and edges to complete the cube. Switch between Two-Look PLL and all 21 Full PLL cases.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 self-start">
          <button
            type="button"
            onClick={() => switchMode('two-look')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'two-look'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Two-Look PLL
          </button>
          <button
            type="button"
            onClick={() => switchMode('full')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'full'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Full PLL ({cases.length})
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : mode === 'two-look' ? (
        <div className="space-y-10">
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Step 1: Corner Permutation (Adjacent &amp; Diagonal Swap)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Permute all four corners into their correct relative positions.
              </p>
            </div>
            <div className="space-y-3">
              {twoLookCorner.map((c) => (
                <CaseCard key={c.id} item={c} viewMode="list" />
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Step 2: Edge Permutation (Ua, Ub, H, Z)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Permute the four last-layer edges to finish the solve.
              </p>
            </div>
            <div className="space-y-3">
              {twoLookEdge.map((c) => (
                <CaseCard key={c.id} item={c} viewMode="list" />
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-3">
          {cases.map((c) => (
            <CaseCard key={c.id} item={c} viewMode="list" />
          ))}
        </div>
      )}
    </div>
  );
};
