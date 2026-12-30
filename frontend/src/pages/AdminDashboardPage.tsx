import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  FolderTree,
  Layers,
  Upload,
  Plus,
  Trash2,
  Edit3,
  Sparkles,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { AlgorithmCase, Category, Difficulty, StatisticsData, Algorithm } from '../types';
import { CubeDiagram } from '../components/cube/CubeDiagram';
import { NotationDisplay } from '../components/cube/NotationDisplay';

type AdminTab = 'overview' | 'categories' | 'cases' | 'import';

interface PreviewRow {
  rowIndex: number;
  valid: boolean;
  isDuplicateCase: boolean;
  isDuplicateAlgorithm: boolean;
  errors: string[];
  item?: {
    caseNumber: string;
    caseName: string;
    slug: string;
    notation: string;
    moveCount: number;
    rotationCount: number;
  };
}

export const AdminDashboardPage: React.FC = () => {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = React.useState<AdminTab>('overview');
  const [banner, setBanner] = React.useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 5000);
  };

  const { data: stats } = useQuery({
    queryKey: ['statistics'],
    queryFn: () => apiFetch<{ data: StatisticsData }>('/statistics').then((r) => r.data),
    enabled: user?.role === 'ADMIN',
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ data: Category[] }>('/categories').then((r) => r.data),
    enabled: user?.role === 'ADMIN',
  });

  const { data: allCases = [] } = useQuery({
    queryKey: ['admin-cases'],
    queryFn: () =>
      apiFetch<{ data: AlgorithmCase[] }>('/cases?includeInactive=true&limit=200').then((r) => r.data),
    enabled: user?.role === 'ADMIN',
  });

  // Category form state
  const [catName, setCatName] = React.useState('');
  const [catSlug, setCatSlug] = React.useState('');
  const [catDesc, setCatDesc] = React.useState('');
  const [catOrder, setCatOrder] = React.useState(0);

  // Case modal / form state
  const [selectedCaseId, setSelectedCaseId] = React.useState<string | null>(null);
  const [caseSearch, setCaseSearch] = React.useState('');
  const [editingCase, setEditingCase] = React.useState<Partial<AlgorithmCase> | null>(null);

  // Algorithm form state
  const [algForm, setAlgForm] = React.useState({
    id: '',
    notation: '',
    title: '',
    difficulty: 'INTERMEDIATE' as Difficulty,
    executionNotes: '',
    fingerTricks: '',
    source: '',
    isRecommended: false,
    displayOrder: 0,
    isActive: true,
  });

  // Bulk import state
  const [importFormat, setImportFormat] = React.useState<'json' | 'csv'>('json');
  const [importPayload, setImportPayload] = React.useState('');
  const [previewData, setPreviewData] = React.useState<{
    totalRows: number;
    validRows: number;
    errorRows: number;
    duplicateCases: number;
    duplicateAlgorithms: number;
    rows: PreviewRow[];
  } | null>(null);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-cases'] });
    queryClient.invalidateQueries({ queryKey: ['cases'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
    queryClient.invalidateQueries({ queryKey: ['statistics'] });
  };

  const createCategoryMut = useMutation({
    mutationFn: (body: { name: string; slug: string; description: string; displayOrder: number }) =>
      apiFetch('/categories', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      invalidateAll();
      setCatName('');
      setCatSlug('');
      setCatDesc('');
      notify('ok', 'Category created.');
    },
    onError: (e: Error) => notify('err', e.message),
  });

  const deleteCategoryMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidateAll();
      notify('ok', 'Category deleted.');
    },
    onError: (e: Error) => notify('err', e.message),
  });

  const saveCaseMut = useMutation({
    mutationFn: (payload: Partial<AlgorithmCase>) => {
      if (payload.id) {
        return apiFetch(`/cases/${payload.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      }
      return apiFetch('/cases', { method: 'POST', body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      invalidateAll();
      setEditingCase(null);
      notify('ok', 'Case saved.');
    },
    onError: (e: Error) => notify('err', e.message),
  });

  const deleteCaseMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/cases/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidateAll();
      if (selectedCaseId) setSelectedCaseId(null);
      notify('ok', 'Case deleted.');
    },
    onError: (e: Error) => notify('err', e.message),
  });

  const saveAlgMut = useMutation({
    mutationFn: (payload: { caseId: string; data: typeof algForm }) => {
      if (payload.data.id) {
        return apiFetch(`/algorithms/${payload.data.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            notation: payload.data.notation,
            title: payload.data.title || null,
            difficulty: payload.data.difficulty,
            executionNotes: payload.data.executionNotes || null,
            fingerTricks: payload.data.fingerTricks || null,
            source: payload.data.source || null,
            isRecommended: payload.data.isRecommended,
            displayOrder: Number(payload.data.displayOrder) || 0,
            isActive: payload.data.isActive,
          }),
        });
      }
      return apiFetch(`/cases/${payload.caseId}/algorithms`, {
        method: 'POST',
        body: JSON.stringify({
          notation: payload.data.notation,
          title: payload.data.title || null,
          difficulty: payload.data.difficulty,
          executionNotes: payload.data.executionNotes || null,
          fingerTricks: payload.data.fingerTricks || null,
          source: payload.data.source || null,
          isRecommended: payload.data.isRecommended,
          displayOrder: Number(payload.data.displayOrder) || 0,
          isActive: payload.data.isActive,
        }),
      });
    },
    onSuccess: () => {
      invalidateAll();
      setAlgForm({
        id: '',
        notation: '',
        title: '',
        difficulty: 'INTERMEDIATE',
        executionNotes: '',
        fingerTricks: '',
        source: '',
        isRecommended: false,
        displayOrder: 0,
        isActive: true,
      });
      notify('ok', 'Algorithm saved.');
    },
    onError: (e: Error) => notify('err', e.message),
  });

  const deleteAlgMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/algorithms/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidateAll();
      notify('ok', 'Algorithm deleted.');
    },
    onError: (e: Error) => notify('err', e.message),
  });

  const markRecommendedMut = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/algorithms/${id}`, { method: 'PUT', body: JSON.stringify({ isRecommended: true }) }),
    onSuccess: () => {
      invalidateAll();
      notify('ok', 'Recommended algorithm updated.');
    },
    onError: (e: Error) => notify('err', e.message),
  });

  const handleImageUpload = async (caseId: string, file: File) => {
    const fd = new FormData();
    fd.append('image', file);
    try {
      await apiFetch(`/cases/${caseId}/image`, { method: 'POST', body: fd });
      invalidateAll();
      notify('ok', 'Case image uploaded.');
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Upload failed');
    }
  };

  const handleImageDelete = async (caseId: string) => {
    try {
      await apiFetch(`/cases/${caseId}/image`, { method: 'DELETE' });
      invalidateAll();
      notify('ok', 'Case image deleted.');
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Delete failed');
    }
  };

  const handlePreviewImport = async () => {
    try {
      const res = await apiFetch<{ data: typeof previewData }>('/admin/import/preview', {
        method: 'POST',
        body: JSON.stringify({ format: importFormat, payload: importPayload }),
      });
      setPreviewData(res.data);
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Preview failed');
    }
  };

  const handleCommitImport = async () => {
    try {
      const res = await apiFetch<{
        data: { createdCases: number; createdAlgorithms: number; skippedAlgorithms: number };
      }>('/admin/import/commit', {
        method: 'POST',
        body: JSON.stringify({ format: importFormat, payload: importPayload }),
      });
      invalidateAll();
      setPreviewData(null);
      setImportPayload('');
      notify(
        'ok',
        `Imported ${res.data.createdCases} cases and ${res.data.createdAlgorithms} algorithms (${res.data.skippedAlgorithms} skipped).`
      );
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Import failed');
    }
  };

  if (loading) {
    return <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="max-w-lg mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Administrator Access Required</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Please sign in with an administrator account to manage categories, cases, algorithms, and imports.
        </p>
        <Link
          to="/login"
          className="inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  const selectedCase = allCases.find((c) => c.id === selectedCaseId) || null;
  const filteredCases = allCases.filter((c) => {
    if (!caseSearch.trim()) return true;
    const q = caseSearch.toLowerCase();
    return (
      c.caseName.toLowerCase().includes(q) ||
      c.caseNumber.toLowerCase().includes(q) ||
      c.category.slug.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Manage CFOP categories, cases, algorithms, images, and bulk imports.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
          {[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'categories', label: 'Categories', icon: FolderTree },
            { id: 'cases', label: 'Cases & Algs', icon: Layers },
            { id: 'import', label: 'Bulk Import', icon: Upload },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AdminTab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === item.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {banner && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-200'
          }`}
        >
          {banner.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{banner.text}</span>
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {[
              { label: 'Total Cases', value: stats.totalCases },
              { label: 'Total Algorithms', value: stats.totalAlgorithms },
              { label: 'F2L Cases', value: stats.f2lCases },
              { label: 'OLL Cases', value: stats.ollCases },
              { label: 'PLL Cases', value: stats.pllCases },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
              >
                <div className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="font-bold text-slate-900 dark:text-white">Recently Updated Algorithms</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {stats.recentlyUpdatedAlgs.map((alg) => (
                <div key={alg.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 mr-2">
                      {alg.algorithmCase.caseNumber}
                    </span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">{alg.notation}</span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(alg.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: CATEGORIES */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">
                      {cat.name}{' '}
                      <span className="text-xs font-mono text-slate-400">/{cat.slug}</span>
                    </h3>
                    <p className="text-xs text-slate-500">{cat.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCategoryMut.mutate(cat.id)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                    title="Delete category"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {cat.subcategories.map((sub) => (
                    <span
                      key={sub.id}
                      className="rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300"
                    >
                      {sub.name} ({sub._count?.cases ?? 0})
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              createCategoryMut.mutate({
                name: catName,
                slug: catSlug,
                description: catDesc,
                displayOrder: Number(catOrder) || 0,
              });
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 self-start"
          >
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Plus className="h-4 w-4" /> Add Category
            </h3>
            <input
              type="text"
              required
              placeholder="Name (e.g. ZBLL)"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Slug (e.g. zbll)"
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Description"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              rows={2}
            />
            <input
              type="number"
              placeholder="Display Order"
              value={catOrder}
              onChange={(e) => setCatOrder(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Create Category
            </button>
          </form>
        </div>
      )}

      {/* TAB: CASES & ALGORITHMS */}
      {tab === 'cases' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left column: Case list */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex gap-2">
              <input
                type="search"
                value={caseSearch}
                onChange={(e) => setCaseSearch(e.target.value)}
                placeholder="Filter cases..."
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  setEditingCase({
                    categoryId: categories[0]?.id || '',
                    subcategoryId: categories[0]?.subcategories[0]?.id || '',
                    caseNumber: '',
                    caseName: '',
                    slug: '',
                    description: '',
                    difficulty: 'INTERMEDIATE',
                    isActive: true,
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="h-4 w-4" /> New Case
              </button>
            </div>

            <div className="max-h-[600px] overflow-y-auto space-y-2 pr-1">
              {filteredCases.map((c) => (
                <div
                  key={c.id}
                  onClick={() => {
                    setSelectedCaseId(c.id);
                    setEditingCase(null);
                  }}
                  className={`rounded-xl border p-3 cursor-pointer transition-colors flex items-center justify-between gap-3 ${
                    selectedCaseId === c.id
                      ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CubeDiagram
                      categorySlug={c.category.slug}
                      cubeState={c.cubeState}
                      imageUrl={c.imageUrl}
                      caseName={c.caseName}
                      size={44}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        <span className="font-mono text-indigo-600 dark:text-indigo-400 mr-1.5">
                          {c.caseNumber}
                        </span>
                        {c.caseName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {c.category.name} · {c.algorithms.length} alg(s) {!c.isActive && '· Inactive'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right column: Case Editor or Selected Case Algorithms */}
          <div className="lg:col-span-7">
            {editingCase ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveCaseMut.mutate(editingCase);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    {editingCase.id ? 'Edit Case' : 'Create New Case'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingCase(null)}
                    className="text-xs text-slate-500 hover:underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Category</label>
                    <select
                      value={editingCase.categoryId || ''}
                      onChange={(e) => {
                        const cat = categories.find((c) => c.id === e.target.value);
                        setEditingCase({
                          ...editingCase,
                          categoryId: e.target.value,
                          subcategoryId: cat?.subcategories[0]?.id || '',
                        });
                      }}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">Subcategory</label>
                    <select
                      value={editingCase.subcategoryId || ''}
                      onChange={(e) => setEditingCase({ ...editingCase, subcategoryId: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      {(categories.find((c) => c.id === editingCase.categoryId)?.subcategories || []).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Case Number (e.g. OLL-21)"
                    value={editingCase.caseNumber || ''}
                    onChange={(e) => setEditingCase({ ...editingCase, caseNumber: e.target.value })}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Case Name"
                    value={editingCase.caseName || ''}
                    onChange={(e) => setEditingCase({ ...editingCase, caseName: e.target.value })}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Slug (e.g. oll-21)"
                    value={editingCase.slug || ''}
                    onChange={(e) => setEditingCase({ ...editingCase, slug: e.target.value })}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <select
                    value={editingCase.difficulty || 'INTERMEDIATE'}
                    onChange={(e) => setEditingCase({ ...editingCase, difficulty: e.target.value as Difficulty })}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </div>

                <textarea
                  placeholder="Case description..."
                  value={editingCase.description || ''}
                  onChange={(e) => setEditingCase({ ...editingCase, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  rows={2}
                />

                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={editingCase.isActive ?? true}
                    onChange={(e) => setEditingCase({ ...editingCase, isActive: e.target.checked })}
                  />
                  Active (published)
                </label>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Save Case
                </button>
              </form>
            ) : selectedCase ? (
              <div className="space-y-5">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <CubeDiagram
                        categorySlug={selectedCase.category.slug}
                        cubeState={selectedCase.cubeState}
                        imageUrl={selectedCase.imageUrl}
                        caseName={selectedCase.caseName}
                        size={72}
                      />
                      <div>
                        <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                          {selectedCase.caseNumber} · {selectedCase.caseName}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {selectedCase.category.name} / {selectedCase.subcategory.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                        <ImageIcon className="h-3.5 w-3.5" />
                        {selectedCase.imageUrl ? 'Update Image' : 'Upload Image'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleImageUpload(selectedCase.id, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {selectedCase.imageUrl && (
                        <button
                          type="button"
                          onClick={() => handleImageDelete(selectedCase.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 px-2.5 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                          title="Delete uploaded image"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete Image
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingCase(selectedCase)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Edit case"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCaseMut.mutate(selectedCase.id)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Delete case"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Algorithms for selected case */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                  <h4 className="font-bold text-slate-900 dark:text-white">
                    Algorithms ({selectedCase.algorithms.length})
                  </h4>

                  <div className="space-y-2.5">
                    {selectedCase.algorithms.map((alg: Algorithm) => (
                      <div
                        key={alg.id}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {alg.isRecommended && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                                <Sparkles className="h-2.5 w-2.5" /> Recommended
                              </span>
                            )}
                            {alg.title && <span className="text-xs font-semibold">{alg.title}</span>}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {!alg.isRecommended && (
                              <button
                                type="button"
                                onClick={() => markRecommendedMut.mutate(alg.id)}
                                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                              >
                                Set Recommended
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setAlgForm({
                                  id: alg.id,
                                  notation: alg.notation,
                                  title: alg.title || '',
                                  difficulty: alg.difficulty,
                                  executionNotes: alg.executionNotes || '',
                                  fingerTricks: alg.fingerTricks || '',
                                  source: alg.source || '',
                                  isRecommended: alg.isRecommended,
                                  displayOrder: alg.displayOrder,
                                  isActive: alg.isActive,
                                })
                              }
                              className="p-1 text-slate-500 hover:text-indigo-600 cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteAlgMut.mutate(alg.id)}
                              className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <NotationDisplay
                          notation={alg.notation}
                          moveCount={alg.moveCount}
                          rotationCount={alg.rotationCount}
                          size="sm"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Add / Edit Algorithm Form */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveAlgMut.mutate({ caseId: selectedCase.id, data: algForm });
                    }}
                    className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        {algForm.id ? 'Edit Algorithm' : 'Add Algorithm'}
                      </h5>
                      {algForm.id && (
                        <button
                          type="button"
                          onClick={() =>
                            setAlgForm({
                              id: '',
                              notation: '',
                              title: '',
                              difficulty: 'INTERMEDIATE',
                              executionNotes: '',
                              fingerTricks: '',
                              source: '',
                              isRecommended: false,
                              displayOrder: 0,
                              isActive: true,
                            })
                          }
                          className="text-xs text-slate-500 hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      required
                      placeholder="Notation (e.g. R U R' U R U2 R')"
                      value={algForm.notation}
                      onChange={(e) => setAlgForm({ ...algForm, notation: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Title (optional, e.g. Standard OH)"
                        value={algForm.title}
                        onChange={(e) => setAlgForm({ ...algForm, title: e.target.value })}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                      />
                      <select
                        value={algForm.difficulty}
                        onChange={(e) => setAlgForm({ ...algForm, difficulty: e.target.value as Difficulty })}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                      >
                        <option value="BEGINNER">Beginner</option>
                        <option value="INTERMEDIATE">Intermediate</option>
                        <option value="ADVANCED">Advanced</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Finger tricks (optional)"
                        value={algForm.fingerTricks}
                        onChange={(e) => setAlgForm({ ...algForm, fingerTricks: e.target.value })}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Source / reference (optional)"
                        value={algForm.source}
                        onChange={(e) => setAlgForm({ ...algForm, source: e.target.value })}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                      />
                    </div>

                    <textarea
                      placeholder="Execution notes..."
                      value={algForm.executionNotes}
                      onChange={(e) => setAlgForm({ ...algForm, executionNotes: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                      rows={2}
                    />

                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-2 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={algForm.isRecommended}
                          onChange={(e) => setAlgForm({ ...algForm, isRecommended: e.target.checked })}
                        />
                        Mark as Recommended
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={algForm.isActive}
                          onChange={(e) => setAlgForm({ ...algForm, isActive: e.target.checked })}
                        />
                        Active (published)
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                    >
                      {algForm.id ? 'Update Algorithm' : 'Add Algorithm to Case'}
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-sm text-slate-500">
                Select a case on the left to manage its algorithms or click &quot;New Case&quot;.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: BULK IMPORT */}
      {tab === 'import' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">Bulk Import (JSON or CSV)</h2>
              <p className="text-xs text-slate-500">
                Validate notation, detect duplicates, and preview rows before committing to PostgreSQL.
              </p>
            </div>
            <select
              value={importFormat}
              onChange={(e) => setImportFormat(e.target.value as 'json' | 'csv')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
            >
              <option value="json">JSON Array</option>
              <option value="csv">CSV</option>
            </select>
          </div>

          <textarea
            value={importPayload}
            onChange={(e) => setImportPayload(e.target.value)}
            placeholder={
              importFormat === 'json'
                ? '[{"categorySlug":"oll","subcategorySlug":"oll-full","caseNumber":"OLL-27","caseName":"Sune","slug":"oll-27","notation":"R U R\' U R U2 R\'","isRecommended":true}]'
                : 'categorySlug,subcategorySlug,caseNumber,caseName,slug,notation,isRecommended\noll,oll-full,OLL-27,Sune,oll-27,R U R\' U R U2 R\',true'
            }
            rows={8}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs"
          />

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handlePreviewImport}
              disabled={!importPayload.trim()}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              Preview &amp; Validate
            </button>

            {previewData && previewData.errorRows === 0 && (
              <button
                type="button"
                onClick={handleCommitImport}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Commit Import ({previewData.validRows} rows)
              </button>
            )}
          </div>

          {previewData && (
            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap gap-4 text-xs font-medium">
                <span>Total: {previewData.totalRows}</span>
                <span className="text-emerald-600">Valid: {previewData.validRows}</span>
                <span className="text-rose-600">Errors: {previewData.errorRows}</span>
                <span className="text-amber-600">Existing Cases: {previewData.duplicateCases}</span>
                <span className="text-amber-600">Duplicate Algs: {previewData.duplicateAlgorithms}</span>
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {previewData.rows.map((row) => (
                  <div key={row.rowIndex} className="py-2 flex items-start justify-between gap-4">
                    <div>
                      <span className="font-mono font-bold mr-2">Row {row.rowIndex}</span>
                      {row.item && (
                        <span>
                          {row.item.caseNumber} · <code className="font-mono">{row.item.notation}</code> (
                          {row.item.moveCount}m, {row.item.rotationCount}r)
                        </span>
                      )}
                      {row.errors.length > 0 && (
                        <div className="text-rose-600 mt-0.5">{row.errors.join('; ')}</div>
                      )}
                    </div>
                    <span className={row.valid ? 'text-emerald-600' : 'text-rose-600'}>
                      {row.valid ? (row.isDuplicateAlgorithm ? 'Dup Alg (skip)' : 'Ready') : 'Error'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
