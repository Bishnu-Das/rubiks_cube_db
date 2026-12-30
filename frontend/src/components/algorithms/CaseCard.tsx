import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Layers, ArrowRight } from 'lucide-react';
import type { AlgorithmCase } from '../../types';
import { CubeDiagram } from '../cube/CubeDiagram';
import { NotationDisplay } from '../cube/NotationDisplay';
import { usePreferences } from '../../context/PreferencesContext';

interface CaseCardProps {
  item: AlgorithmCase;
  viewMode?: 'grid' | 'list';
}

const DIFFICULTY_BADGE: Record<string, string> = {
  BEGINNER: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  INTERMEDIATE: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  ADVANCED: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
};

export const CaseCard: React.FC<CaseCardProps> = ({ item, viewMode = 'grid' }) => {
  const { favoriteCaseIds, preferredAlgorithmMap, checkedAlgorithmIds, toggleFavorite, toggleCheckedAlgorithm } =
    usePreferences();
  const isFav = favoriteCaseIds.has(item.id);

  const preferredId = preferredAlgorithmMap[item.id];
  const primaryAlg =
    item.algorithms.find((a) => a.id === preferredId) ||
    item.algorithms.find((a) => a.isRecommended) ||
    item.algorithms[0];

  const isChecked = primaryAlg ? checkedAlgorithmIds.has(primaryAlg.id) : false;
  const altCount = Math.max(0, item.algorithms.length - 1);
  const detailUrl = `/algorithms/${item.category.slug}/${item.slug}`;

  if (viewMode === 'list') {
    return (
      <div
        className={`group rounded-xl border bg-white dark:bg-slate-900 p-4 transition-colors flex flex-row items-center gap-4 sm:gap-6 ${
          isChecked
            ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50/20 dark:bg-emerald-950/15'
            : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
        }`}
      >
        {/* Image at the left */}
        <Link to={detailUrl} className="shrink-0">
          <CubeDiagram
            categorySlug={item.category.slug}
            cubeState={item.cubeState}
            imageUrl={item.imageUrl}
            caseName={item.caseName}
            size={96}
          />
        </Link>

        {/* Algorithm & case info in a row */}
        <div className="flex-1 min-w-0 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                {item.caseNumber}
              </span>
              <Link
                to={detailUrl}
                className="font-semibold text-sm sm:text-base text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 truncate"
              >
                {item.caseName}
              </Link>
              <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${DIFFICULTY_BADGE[item.difficulty]}`}>
                {item.difficulty.toLowerCase()}
              </span>
              {altCount > 0 && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <Layers className="h-3.5 w-3.5" />
                  +{altCount} alt
                </span>
              )}
            </div>

            {primaryAlg ? (
              <div className="py-1">
                <NotationDisplay
                  notation={primaryAlg.notation}
                  moveCount={primaryAlg.moveCount}
                  rotationCount={primaryAlg.rotationCount}
                  size="lg"
                />
              </div>
            ) : (
              <span className="text-sm text-slate-400 italic">No algorithm yet</span>
            )}

            {item.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{item.description}</p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
            {primaryAlg && (
              <label
                onClick={(e) => e.stopPropagation()}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  isChecked
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleCheckedAlgorithm(primaryAlg.id)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span>{isChecked ? 'Checked' : 'Check'}</span>
              </label>
            )}

            <button
              type="button"
              onClick={() => toggleFavorite(item.id)}
              aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                isFav
                  ? 'border-amber-300 bg-amber-50 text-amber-500 dark:border-amber-700 dark:bg-amber-950/60'
                  : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
              }`}
            >
              <Star className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
            </button>

            <Link
              to={detailUrl}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Details <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`group rounded-xl border bg-white dark:bg-slate-900 p-4 hover:shadow-sm transition-all flex flex-col justify-between gap-3 ${
        isChecked
          ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50/20 dark:bg-emerald-950/15'
          : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
              {item.caseNumber}
            </span>
            <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${DIFFICULTY_BADGE[item.difficulty]}`}>
              {item.difficulty.toLowerCase()}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {primaryAlg && (
              <label
                onClick={(e) => e.stopPropagation()}
                title={isChecked ? 'Uncheck algorithm' : 'Check algorithm'}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                  isChecked
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleCheckedAlgorithm(primaryAlg.id)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span>{isChecked ? 'Checked' : 'Check'}</span>
              </label>
            )}
            <button
              type="button"
              onClick={() => toggleFavorite(item.id)}
              aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                isFav
                  ? 'border-amber-300 bg-amber-50 text-amber-500 dark:border-amber-700 dark:bg-amber-950/60'
                  : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
              }`}
            >
              <Star className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        <Link to={detailUrl} className="flex justify-center py-2">
          <CubeDiagram
            categorySlug={item.category.slug}
            cubeState={item.cubeState}
            imageUrl={item.imageUrl}
            caseName={item.caseName}
            size={112}
          />
        </Link>

        <div className="mt-2">
          <Link
            to={detailUrl}
            className="font-semibold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 block truncate"
          >
            {item.caseName}
          </Link>
          {item.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{item.description}</p>
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
        {primaryAlg ? (
          <NotationDisplay
            notation={primaryAlg.notation}
            moveCount={primaryAlg.moveCount}
            rotationCount={primaryAlg.rotationCount}
            size="sm"
          />
        ) : (
          <span className="text-xs text-slate-400 italic">No algorithm yet</span>
        )}

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
          <span>{altCount > 0 ? `${altCount} alternative${altCount > 1 ? 's' : ''}` : '1 algorithm'}</span>
          <Link
            to={detailUrl}
            className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Details <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
};
