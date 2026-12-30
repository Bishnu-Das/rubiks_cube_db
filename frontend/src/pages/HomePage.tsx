import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Layers, Sparkles, TrendingUp, Clock, BookOpen } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { StatisticsData } from '../types';
import { CaseCard } from '../components/algorithms/CaseCard';
import { usePreferences } from '../context/PreferencesContext';

export const HomePage: React.FC = () => {
  const { recentlyViewed } = usePreferences();

  const { data: stats, isLoading } = useQuery({
    queryKey: ['statistics'],
    queryFn: () => apiFetch<{ data: StatisticsData }>('/statistics').then((r) => r.data),
  });

  return (
    <div className="space-y-14">
      {/* Hero Section */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-12">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 dark:bg-indigo-950/70 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            CFOP Speedcubing Algorithm Database
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Master F2L, OLL, and PLL with verified algorithms.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong>CFOP</strong> (Cross, First Two Layers, Orientation of the Last Layer, Permutation of the Last
            Layer) is the premier speedcubing method. Explore Two-Look fundamentals and full competitive algorithm sets
            with multiple finger-trick-friendly alternatives per case.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/algorithms/f2l"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Start with F2L <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/algorithms/oll"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Browse 57 OLL
            </Link>
            <Link
              to="/algorithms/pll"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Browse 21 PLL
            </Link>
          </div>
        </div>

        {/* Stats Strip */}
        <div className="mt-10 pt-8 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {isLoading ? '—' : stats?.totalAlgorithms ?? 0}
            </div>
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Total Algorithms</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {isLoading ? '—' : stats?.f2lCases ?? 0}
            </div>
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">F2L Cases</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {isLoading ? '—' : stats?.ollCases ?? 0}
            </div>
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">OLL Cases</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {isLoading ? '—' : stats?.pllCases ?? 0}
            </div>
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">PLL Cases</div>
          </div>
        </div>
      </section>

      {/* CFOP Sections */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            CFOP Learning Path
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            to="/algorithms/f2l"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Step 2 · F2L
              </span>
              <span className="text-xs text-slate-500">{stats?.f2lCases ?? 0} cases</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">First Two Layers</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Pair and insert corner-edge pairs simultaneously. Includes Basic F2L intuition and Advanced slot solutions.
            </p>
            <div className="text-sm font-medium text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 pt-1">
              Explore F2L <ArrowRight className="h-4 w-4" />
            </div>
          </Link>

          <Link
            to="/algorithms/oll"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Step 3 · OLL
              </span>
              <span className="text-xs text-slate-500">{stats?.ollCases ?? 0} cases</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Orientation of Last Layer</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Orient all top-layer yellow stickers in one look, or start with Two-Look OLL (Edge + Corner orientation).
            </p>
            <div className="text-sm font-medium text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 pt-1">
              Explore OLL <ArrowRight className="h-4 w-4" />
            </div>
          </Link>

          <Link
            to="/algorithms/pll"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Step 4 · PLL
              </span>
              <span className="text-xs text-slate-500">{stats?.pllCases ?? 0} cases</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Permutation of Last Layer</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Finish the solve by permuting all last-layer pieces. Switch between Two-Look PLL and all 21 Full PLL cases.
            </p>
            <div className="text-sm font-medium text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 pt-1">
              Explore PLL <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        </div>
      </section>

      {/* Two-Look vs Full Quick Categories */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            New to Last Layer? Start with 4-Look Last Layer (Two-Look OLL + Two-Look PLL)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Learn just 16 essential algorithms before tackling all 78 full OLL &amp; PLL cases.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to="/algorithms/oll?mode=two-look"
            className="rounded-lg bg-slate-100 dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            Two-Look OLL
          </Link>
          <Link
            to="/algorithms/pll?mode=two-look"
            className="rounded-lg bg-slate-100 dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            Two-Look PLL
          </Link>
        </div>
      </section>

      {/* Recently Viewed (if any) */}
      {recentlyViewed.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-400" />
            Recently Viewed
          </h2>
          <div className="flex flex-wrap gap-2">
            {recentlyViewed.slice(0, 6).map((rc) => (
              <Link
                key={rc.id}
                to={`/algorithms/${rc.categorySlug}/${rc.slug}`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:border-indigo-400"
              >
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{rc.caseNumber}</span>
                <span>{rc.caseName}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Popular Algorithms */}
      {stats && stats.popularCases.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            Popular Algorithms
          </h2>
          <div className="space-y-3">
            {stats.popularCases.map((c) => (
              <CaseCard key={c.id} item={c} viewMode="list" />
            ))}
          </div>
        </section>
      )}

      {/* Recently Added */}
      {stats && stats.recentlyAdded.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Recently Added Cases</h2>
          <div className="space-y-3">
            {stats.recentlyAdded.map((c) => (
              <CaseCard key={c.id} item={c} viewMode="list" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
