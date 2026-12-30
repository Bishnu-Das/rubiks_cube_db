import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { useAuth } from './AuthContext';
import type { FavoriteItem } from '../types';

export interface RecentCaseEntry {
  id: string;
  slug: string;
  caseNumber: string;
  caseName: string;
  categorySlug: string;
  viewedAt: number;
}

interface PreferencesContextValue {
  favoriteCaseIds: Set<string>;
  preferredAlgorithmMap: Record<string, string>;
  checkedAlgorithmIds: Set<string>;
  toggleFavorite: (caseId: string) => void;
  setPreferredAlgorithm: (caseId: string, algorithmId: string) => void;
  toggleCheckedAlgorithm: (algorithmId: string) => void;
  recentlyViewed: RecentCaseEntry[];
  recordViewedCase: (entry: Omit<RecentCaseEntry, 'viewedAt'>) => void;
}

const PreferencesContext = React.createContext<PreferencesContextValue | null>(null);

const GUEST_FAVS_KEY = 'cubelib_guest_favorites';
const GUEST_PREFS_KEY = 'cubelib_guest_preferred_algs';
const GUEST_CHECKED_KEY = 'cubelib_guest_checked_algs';
const RECENT_KEY = 'cubelib_recently_viewed';

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [guestFavs, setGuestFavs] = React.useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(GUEST_FAVS_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [guestPrefs, setGuestPrefs] = React.useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(GUEST_PREFS_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const [guestChecked, setGuestChecked] = React.useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(GUEST_CHECKED_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = React.useState<RecentCaseEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const { data: serverFavs } = useQuery({
    queryKey: ['favorites', user?.id],
    queryFn: () => apiFetch<{ data: FavoriteItem[] }>('/favorites').then((r) => r.data),
    enabled: Boolean(user),
  });

  const { data: serverChecked } = useQuery({
    queryKey: ['checked-algorithms', user?.id],
    queryFn: () =>
      apiFetch<{ data: Array<{ algorithmId: string }> }>('/checked-algorithms').then((r) => r.data),
    enabled: Boolean(user),
  });

  const addFavMut = useMutation({
    mutationFn: (payload: { caseId: string; preferredAlgorithmId?: string }) =>
      apiFetch('/favorites', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['favorites'] }),
  });

  const removeFavMut = useMutation({
    mutationFn: (caseId: string) => apiFetch(`/favorites/${caseId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['favorites'] }),
  });

  const checkAlgMut = useMutation({
    mutationFn: (algorithmId: string) =>
      apiFetch('/checked-algorithms', { method: 'POST', body: JSON.stringify({ algorithmId }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['checked-algorithms'] }),
  });

  const uncheckAlgMut = useMutation({
    mutationFn: (algorithmId: string) => apiFetch(`/checked-algorithms/${algorithmId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['checked-algorithms'] }),
  });

  const favoriteCaseIds = React.useMemo(() => {
    if (user && serverFavs) {
      return new Set(serverFavs.map((f) => f.caseId));
    }
    return new Set(guestFavs);
  }, [user, serverFavs, guestFavs]);

  const preferredAlgorithmMap = React.useMemo(() => {
    if (user && serverFavs) {
      const map: Record<string, string> = {};
      for (const f of serverFavs) {
        if (f.preferredAlgorithmId) map[f.caseId] = f.preferredAlgorithmId;
      }
      return map;
    }
    return guestPrefs;
  }, [user, serverFavs, guestPrefs]);

  const checkedAlgorithmIds = React.useMemo(() => {
    if (user && serverChecked) {
      return new Set(serverChecked.map((c) => c.algorithmId));
    }
    return new Set(guestChecked);
  }, [user, serverChecked, guestChecked]);

  const toggleFavorite = React.useCallback(
    (caseId: string) => {
      if (user) {
        if (favoriteCaseIds.has(caseId)) {
          removeFavMut.mutate(caseId);
        } else {
          addFavMut.mutate({ caseId });
        }
        return;
      }

      setGuestFavs((prev) => {
        const next = prev.includes(caseId) ? prev.filter((id) => id !== caseId) : [...prev, caseId];
        localStorage.setItem(GUEST_FAVS_KEY, JSON.stringify(next));
        return next;
      });
    },
    [user, favoriteCaseIds, addFavMut, removeFavMut]
  );

  const setPreferredAlgorithm = React.useCallback(
    (caseId: string, algorithmId: string) => {
      if (user) {
        addFavMut.mutate({ caseId, preferredAlgorithmId: algorithmId });
        return;
      }
      setGuestPrefs((prev) => {
        const next = { ...prev, [caseId]: algorithmId };
        localStorage.setItem(GUEST_PREFS_KEY, JSON.stringify(next));
        return next;
      });
    },
    [user, addFavMut]
  );

  const toggleCheckedAlgorithm = React.useCallback(
    (algorithmId: string) => {
      if (user) {
        if (checkedAlgorithmIds.has(algorithmId)) {
          uncheckAlgMut.mutate(algorithmId);
        } else {
          checkAlgMut.mutate(algorithmId);
        }
        return;
      }

      setGuestChecked((prev) => {
        const next = prev.includes(algorithmId)
          ? prev.filter((id) => id !== algorithmId)
          : [...prev, algorithmId];
        localStorage.setItem(GUEST_CHECKED_KEY, JSON.stringify(next));
        return next;
      });
    },
    [user, checkedAlgorithmIds, checkAlgMut, uncheckAlgMut]
  );

  const recordViewedCase = React.useCallback((entry: Omit<RecentCaseEntry, 'viewedAt'>) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((item) => item.id !== entry.id);
      const next = [{ ...entry, viewedAt: Date.now() }, ...filtered].slice(0, 12);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <PreferencesContext.Provider
      value={{
        favoriteCaseIds,
        preferredAlgorithmMap,
        checkedAlgorithmIds,
        toggleFavorite,
        setPreferredAlgorithm,
        toggleCheckedAlgorithm,
        recentlyViewed,
        recordViewedCase,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
};

export function usePreferences() {
  const ctx = React.useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}
