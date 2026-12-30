import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import type { AlgorithmCase } from '../types';
import { CaseCard } from '../components/algorithms/CaseCard';

interface OLLGroupDef {
  key: string;
  title: string;
  description: string;
  match: (c: AlgorithmCase) => boolean;
}

const OLL_SHAPE_GROUPS: OLLGroupDef[] = [
  {
    key: 'cross',
    title: '1. Cross / OCLL (All Edges Oriented)',
    description: 'All 4 edges oriented; orient the remaining corners (also Two-Look Corner Orientation).',
    match: (c) => c.tags.includes('ocll'),
  },
  {
    key: 'corners-oriented',
    title: '2. All Corners Oriented',
    description: 'All 4 corners already oriented; flip 2 edges.',
    match: (c) => c.tags.includes('corners-oriented'),
  },
  {
    key: 'dot',
    title: '3. Dot Shapes (No Edges Oriented)',
    description: 'No U-layer edges oriented.',
    match: (c) => c.tags.includes('dot'),
  },
  {
    key: 'p-shape',
    title: '4. P-Shapes',
    description: '2x2 block + 1 adjacent edge forming a P pattern.',
    match: (c) => c.tags.includes('p-shape'),
  },
  {
    key: 't-shape',
    title: '5. T-Shapes',
    description: 'Line of 3 stickers + 2 corners forming a T pattern.',
    match: (c) => c.tags.includes('t-shape'),
  },
  {
    key: 'c-shape',
    title: '6. C-Shapes',
    description: 'Two adjacent corners + opposite edge forming a C pattern.',
    match: (c) => c.tags.includes('c-shape'),
  },
  {
    key: 'w-shape',
    title: '7. W-Shapes',
    description: 'Staircase W pattern on the U face.',
    match: (c) => c.tags.includes('w-shape'),
  },
  {
    key: 'square',
    title: '8. Square Shapes',
    description: '2x2 yellow square on the U face.',
    match: (c) => c.tags.includes('square'),
  },
  {
    key: 'lightning',
    title: '9. Small Lightning Bolts',
    description: 'Compact 4-sticker lightning bolt pattern.',
    match: (c) => c.tags.includes('lightning'),
  },
  {
    key: 'big-lightning',
    title: '10. Big Lightning Bolts',
    description: 'Extended 5-sticker lightning bolt pattern.',
    match: (c) => c.tags.includes('big-lightning'),
  },
  {
    key: 'fish',
    title: '11. Fish Shapes',
    description: '2x2 block + diagonal wing forming a fish shape.',
    match: (c) => c.tags.includes('fish'),
  },
  {
    key: 'knight',
    title: '12. Knight Move Shapes',
    description: 'L-shaped knight-move pattern on the U face.',
    match: (c) => c.tags.includes('knight'),
  },
  {
    key: 'small-l',
    title: '13. Small L-Shapes',
    description: 'Center + 2 adjacent edges (L) + 1 corner.',
    match: (c) => c.tags.includes('small-l'),
  },
  {
    key: 'i-shape',
    title: '14. I-Shapes (Line)',
    description: '3-in-a-row line of edges with no corners oriented.',
    match: (c) => c.tags.includes('i-shape'),
  },
  {
    key: 'awkward',
    title: '15. Awkward Shapes',
    description: 'Asymmetric 5-sticker patterns.',
    match: (c) => c.tags.includes('awkward'),
  },
];

export const OLLPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'two-look' ? 'two-look' : 'full';
  const [mode, setMode] = React.useState<'two-look' | 'full'>(initialMode);
  const [shapeFilter, setShapeFilter] = React.useState<string>('all');

  const switchMode = (next: 'two-look' | 'full') => {
    setMode(next);
    setSearchParams(next === 'two-look' ? { mode: 'two-look' } : {});
  };

  const { data: cases = [], isLoading } = useQuery({
    queryKey: ['cases', 'oll'],
    queryFn: () =>
      apiFetch<{ data: AlgorithmCase[] }>('/cases?category=oll&limit=200').then((r) => r.data),
  });

  const twoLookEdge = React.useMemo(
    () => cases.filter((c) => c.subcategory.slug === 'oll-two-look-edge' || c.tags.includes('two-look-edge')),
    [cases]
  );
  const twoLookCorner = React.useMemo(
    () => cases.filter((c) => c.subcategory.slug === 'oll-two-look-corner' || c.tags.includes('two-look-corner')),
    [cases]
  );

  const groupedFullOll = React.useMemo(() => {
    return OLL_SHAPE_GROUPS.filter((g) => shapeFilter === 'all' || g.key === shapeFilter)
      .map((grp) => ({
        ...grp,
        items: cases.filter(grp.match),
      }))
      .filter((grp) => grp.items.length > 0);
  }, [cases, shapeFilter]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            OLL — Orientation of the Last Layer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Orient all yellow stickers on the U face. Switch between Two-Look OLL and all 57 standard OLL cases.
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
            Two-Look OLL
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
            Full OLL ({cases.length})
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
                Step 1: Edge Orientation (Yellow Cross)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Form the top-layer yellow cross from Dot, L-shape, or Line patterns.
              </p>
            </div>
            <div className="space-y-3">
              {twoLookEdge.map((c) => (
                <CaseCard key={c.id} item={c} viewMode="list" />
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Step 2: Corner Orientation (7 OCLL Cases)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Orient the remaining last-layer corners once the yellow cross is solved.
              </p>
            </div>
            <div className="space-y-3">
              {twoLookCorner.map((c) => (
                <CaseCard key={c.id} item={c} viewMode="list" />
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Shape Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">Shape:</span>
            <button
              type="button"
              onClick={() => setShapeFilter('all')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                shapeFilter === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              All Shapes ({cases.length})
            </button>
            {OLL_SHAPE_GROUPS.map((grp) => (
              <button
                key={grp.key}
                type="button"
                onClick={() => setShapeFilter(grp.key)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  shapeFilter === grp.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {grp.title.replace(/^\d+\.\s*/, '')}
              </button>
            ))}
          </div>

          <div className="space-y-10">
            {groupedFullOll.map((section) => (
              <section key={section.key} className="space-y-4">
                <div className="flex items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">{section.title}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{section.description}</p>
                  </div>
                  <span className="text-xs font-medium text-slate-500">{section.items.length} cases</span>
                </div>
                <div className="space-y-3">
                  {section.items.map((c) => (
                    <CaseCard key={c.id} item={c} viewMode="list" />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
