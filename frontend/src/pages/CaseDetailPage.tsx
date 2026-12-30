import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Star,
  CheckCircle2,
  Sparkles,
  ArrowUpDown,
  ExternalLink,
  Plus,
  Image as ImageIcon,
  Trash2,
  Edit3,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AlgorithmCase, Algorithm, Difficulty } from '../types';
import { CubeDiagram } from '../components/cube/CubeDiagram';
import { NotationDisplay } from '../components/cube/NotationDisplay';
import { usePreferences } from '../context/PreferencesContext';
import { useAuth } from '../context/AuthContext';

type AlgSort = 'recommended' | 'moves' | 'rotations' | 'beginner' | 'advanced';

const DIFF_ORDER: Record<string, number> = {
  BEGINNER: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
};

export const CaseDetailPage: React.FC = () => {
  const { slug } = useParams<{ category: string; slug: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const {
    favoriteCaseIds,
    preferredAlgorithmMap,
    checkedAlgorithmIds,
    toggleFavorite,
    setPreferredAlgorithm,
    toggleCheckedAlgorithm,
    recordViewedCase,
  } = usePreferences();
  const [sortBy, setSortBy] = React.useState<AlgSort>('recommended');
  const [showAddForm, setShowAddForm] = React.useState(false);
  const [newNotation, setNewNotation] = React.useState('');
  const [newTitle, setNewTitle] = React.useState('');
  const [newDifficulty, setNewDifficulty] = React.useState<Difficulty>('INTERMEDIATE');
  const [newFingerTricks, setNewFingerTricks] = React.useState('');
  const [newNotes, setNewNotes] = React.useState('');
  const [editingAlgId, setEditingAlgId] = React.useState<string | null>(null);
  const [editNotation, setEditNotation] = React.useState('');
  const [editTitle, setEditTitle] = React.useState('');
  const [editDifficulty, setEditDifficulty] = React.useState<Difficulty>('INTERMEDIATE');
  const [editFingerTricks, setEditFingerTricks] = React.useState('');
  const [editNotes, setEditNotes] = React.useState('');
  const [actionMsg, setActionMsg] = React.useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const { data: item, isLoading, error } = useQuery({
    queryKey: ['case', slug],
    queryFn: () => apiFetch<{ data: AlgorithmCase }>(`/cases/slug/${slug}`).then((r) => r.data),
    enabled: Boolean(slug),
  });

  const addAlgorithmMut = useMutation({
    mutationFn: (caseId: string) =>
      apiFetch(`/cases/${caseId}/algorithms`, {
        method: 'POST',
        body: JSON.stringify({
          notation: newNotation,
          title: newTitle || null,
          difficulty: newDifficulty,
          fingerTricks: newFingerTricks || null,
          executionNotes: newNotes || null,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['case', slug] });
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      setNewNotation('');
      setNewTitle('');
      setNewFingerTricks('');
      setNewNotes('');
      setShowAddForm(false);
      setActionMsg({ type: 'ok', text: 'Algorithm added to this case.' });
    },
    onError: (err: Error) => {
      setActionMsg({ type: 'err', text: err.message });
    },
  });

  const updateAlgorithmMut = useMutation({
    mutationFn: (algId: string) =>
      apiFetch(`/algorithms/${algId}`, {
        method: 'PUT',
        body: JSON.stringify({
          notation: editNotation,
          title: editTitle || null,
          difficulty: editDifficulty,
          fingerTricks: editFingerTricks || null,
          executionNotes: editNotes || null,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['case', slug] });
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      setEditingAlgId(null);
      setActionMsg({ type: 'ok', text: 'Algorithm updated.' });
    },
    onError: (err: Error) => {
      setActionMsg({ type: 'err', text: err.message });
    },
  });

  const startEditingAlg = (alg: Algorithm) => {
    setEditingAlgId(alg.id);
    setEditNotation(alg.notation);
    setEditTitle(alg.title || '');
    setEditDifficulty(alg.difficulty);
    setEditFingerTricks(alg.fingerTricks || '');
    setEditNotes(alg.executionNotes || '');
  };

  const handlePhotoUpload = async (caseId: string, file: File) => {
    const fd = new FormData();
    fd.append('image', file);
    try {
      await apiFetch(`/cases/${caseId}/image`, { method: 'POST', body: fd });
      queryClient.invalidateQueries({ queryKey: ['case', slug] });
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      setActionMsg({ type: 'ok', text: 'Case photo updated.' });
    } catch (err) {
      setActionMsg({ type: 'err', text: err instanceof Error ? err.message : 'Photo upload failed' });
    }
  };

  const handlePhotoDelete = async (caseId: string) => {
    try {
      await apiFetch(`/cases/${caseId}/image`, { method: 'DELETE' });
      queryClient.invalidateQueries({ queryKey: ['case', slug] });
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      setActionMsg({ type: 'ok', text: 'Case photo deleted. Reverted to cube diagram.' });
    } catch (err) {
      setActionMsg({ type: 'err', text: err instanceof Error ? err.message : 'Photo delete failed' });
    }
  };

  React.useEffect(() => {
    if (item) {
      recordViewedCase({
        id: item.id,
        slug: item.slug,
        caseNumber: item.caseNumber,
        caseName: item.caseName,
        categorySlug: item.category.slug,
      });
    }
  }, [item, recordViewedCase]);

  const sortedAlgorithms = React.useMemo(() => {
    if (!item) return [];
    const list = [...item.algorithms];
    list.sort((a: Algorithm, b: Algorithm) => {
      if (sortBy === 'moves') return a.moveCount - b.moveCount || a.rotationCount - b.rotationCount;
      if (sortBy === 'rotations') return a.rotationCount - b.rotationCount || a.moveCount - b.moveCount;
      if (sortBy === 'beginner') return DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty] || a.moveCount - b.moveCount;
      if (sortBy === 'advanced') return DIFF_ORDER[b.difficulty] - DIFF_ORDER[a.difficulty] || a.moveCount - b.moveCount;
      // recommended
      if (a.isRecommended !== b.isRecommended) return a.isRecommended ? -1 : 1;
      return a.displayOrder - b.displayOrder || a.moveCount - b.moveCount;
    });
    return list;
  }, [item, sortBy]);

  if (isLoading) {
    return <div className="h-96 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  if (error || !item) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
        <p className="text-slate-600 dark:text-slate-400">Algorithm case not found.</p>
        <Link to="/" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
          Back to Home
        </Link>
      </div>
    );
  }

  const isFav = favoriteCaseIds.has(item.id);
  const preferredId = preferredAlgorithmMap[item.id];
  const recommendedAlg = item.algorithms.find((a) => a.isRecommended) || item.algorithms[0];
  const activePreferredAlg = item.algorithms.find((a) => a.id === preferredId) || recommendedAlg;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          to={`/algorithms/${item.category.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {item.category.name}
        </Link>

        <button
          type="button"
          onClick={() => toggleFavorite(item.id)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            isFav
              ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Star className={`h-4 w-4 ${isFav ? 'fill-current text-amber-500' : ''}`} />
          {isFav ? 'Favorited' : 'Add to Favorites'}
        </button>
      </div>

      {/* Case Header Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col md:flex-row items-center md:items-start gap-8">
        <div className="flex flex-col items-center gap-3">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <CubeDiagram
              categorySlug={item.category.slug}
              cubeState={item.cubeState}
              imageUrl={item.imageUrl}
              caseName={item.caseName}
              size={180}
            />
          </div>
          {user && (
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <ImageIcon className="h-3.5 w-3.5" />
                {item.imageUrl ? 'Update Photo' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePhotoUpload(item.id, f);
                    e.target.value = '';
                  }}
                />
              </label>
              {item.imageUrl && (
                <button
                  type="button"
                  onClick={() => handlePhotoDelete(item.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 px-2.5 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Photo
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex-1 space-y-4 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              {item.caseNumber}
            </span>
            <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {item.category.name} · {item.subcategory.name}
            </span>
            <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {item.difficulty}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {item.caseName}
          </h1>

          {item.description && (
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
              {item.description}
            </p>
          )}

          {activePreferredAlg && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-left">
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                {preferredId && preferredId !== recommendedAlg?.id ? 'Your Preferred Algorithm' : 'Main Recommended Algorithm'}
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
                <NotationDisplay
                  notation={activePreferredAlg.notation}
                  moveCount={activePreferredAlg.moveCount}
                  rotationCount={activePreferredAlg.rotationCount}
                  size="lg"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Algorithms List */}
      <section className="space-y-4">
        {actionMsg && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
              actionMsg.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-200'
            }`}
          >
            {actionMsg.text}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            All Algorithms ({sortedAlgorithms.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {user ? (
              <button
                type="button"
                onClick={() => setShowAddForm((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {showAddForm ? 'Cancel' : 'Add Algorithm'}
              </button>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" /> Sign in to Add Algorithm
              </Link>
            )}

            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-4 w-4 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as AlgSort)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="moves">Sort: Fewest Moves</option>
                <option value="rotations">Sort: Fewest Rotations</option>
                <option value="beginner">Sort: Beginner-Friendly</option>
                <option value="advanced">Sort: Advanced</option>
              </select>
            </div>
          </div>
        </div>

        {showAddForm && user && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addAlgorithmMut.mutate(item.id);
            }}
            className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Add Another Algorithm</h3>
            <input
              type="text"
              required
              placeholder="Notation (e.g. R U R' U R U2 R')"
              value={newNotation}
              onChange={(e) => setNewNotation(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Title (optional, e.g. OH / Left-hand)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <select
                value={newDifficulty}
                onChange={(e) => setNewDifficulty(e.target.value as Difficulty)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Finger tricks (optional)"
              value={newFingerTricks}
              onChange={(e) => setNewFingerTricks(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Execution notes (optional)"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={addAlgorithmMut.isPending}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {addAlgorithmMut.isPending ? 'Saving...' : 'Save Algorithm'}
            </button>
          </form>
        )}

        <div className="space-y-3">
          {sortedAlgorithms.map((alg) => {
            const isPreferred = preferredId === alg.id;
            const isChecked = checkedAlgorithmIds.has(alg.id);
            return (
              <div
                key={alg.id}
                className={`rounded-xl border p-5 transition-colors ${
                  isChecked
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/20 dark:bg-emerald-950/15'
                    : alg.isRecommended
                    ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/30 dark:bg-indigo-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer mr-1">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCheckedAlgorithm(alg.id)}
                        className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span>{isChecked ? 'Checked' : 'Check'}</span>
                    </label>

                    {alg.isRecommended ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        <Sparkles className="h-3 w-3" /> Recommended
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        Alternative
                      </span>
                    )}
                    {alg.title && (
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{alg.title}</span>
                    )}
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {alg.difficulty.toLowerCase()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {user && (
                      <button
                        type="button"
                        onClick={() => (editingAlgId === alg.id ? setEditingAlgId(null) : startEditingAlg(alg))}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        {editingAlgId === alg.id ? 'Cancel' : 'Update'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPreferredAlgorithm(item.id, alg.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        isPreferred
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isPreferred ? 'Preferred' : 'Set as Preferred'}
                    </button>
                  </div>
                </div>

                {editingAlgId === alg.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      updateAlgorithmMut.mutate(alg.id);
                    }}
                    className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800"
                  >
                    <input
                      type="text"
                      required
                      placeholder="Notation (e.g. R U R' U R U2 R')"
                      value={editNotation}
                      onChange={(e) => setEditNotation(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Title (optional)"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                      />
                      <select
                        value={editDifficulty}
                        onChange={(e) => setEditDifficulty(e.target.value as Difficulty)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                      >
                        <option value="BEGINNER">Beginner</option>
                        <option value="INTERMEDIATE">Intermediate</option>
                        <option value="ADVANCED">Advanced</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      placeholder="Finger tricks (optional)"
                      value={editFingerTricks}
                      onChange={(e) => setEditFingerTricks(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <textarea
                      placeholder="Execution notes (optional)"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      rows={2}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={updateAlgorithmMut.isPending}
                        className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                      >
                        {updateAlgorithmMut.isPending ? 'Updating...' : 'Save Update'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingAlgId(null)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <NotationDisplay
                    notation={alg.notation}
                    moveCount={alg.moveCount}
                    rotationCount={alg.rotationCount}
                    size="md"
                  />
                )}

                {(alg.fingerTricks || alg.executionNotes || alg.source) && (
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-400">
                    {alg.fingerTricks && (
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">Finger Tricks: </span>
                        {alg.fingerTricks}
                      </div>
                    )}
                    {alg.executionNotes && (
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">Execution Notes: </span>
                        {alg.executionNotes}
                      </div>
                    )}
                    {alg.source && (
                      <div className="inline-flex items-center gap-1 text-slate-500">
                        <ExternalLink className="h-3 w-3" />
                        <span>Source: {alg.source}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
