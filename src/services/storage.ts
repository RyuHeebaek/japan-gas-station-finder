import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SortOrder } from '../types/station';

export const STORAGE_KEYS = {
  FAVORITES: 'FAVORITES',
  RECENT_SEARCHES: 'RECENT_SEARCHES',
  SELECTED_FUEL: 'SELECTED_FUEL',
  SORT_ORDER: 'SORT_ORDER',
  SHOW_ONLY_FAVORITES: 'SHOW_ONLY_FAVORITES',
  SEARCH_KEYWORD: 'SEARCH_KEYWORD',
} as const;

export interface PersistedFilters {
  selectedFuel?: string;
  sortOrder?: 'asc' | 'desc';
  showOnlyFavorites: boolean;
  searchKeyword?: string;
}

export async function loadFavorites(): Promise<string[] | null> {
  const saved = await AsyncStorage.getItem(STORAGE_KEYS.FAVORITES);
  return saved ? JSON.parse(saved) : null;
}

export function saveFavorites(favorites: string[]): Promise<void> {
  return AsyncStorage.setItem(
    STORAGE_KEYS.FAVORITES,
    JSON.stringify(favorites),
  );
}

export async function loadRecentSearches(): Promise<string[] | null> {
  const saved = await AsyncStorage.getItem(STORAGE_KEYS.RECENT_SEARCHES);
  return saved ? JSON.parse(saved) : null;
}

export function saveRecentSearches(searches: string[]): Promise<void> {
  return AsyncStorage.setItem(
    STORAGE_KEYS.RECENT_SEARCHES,
    JSON.stringify(searches),
  );
}

export async function loadPersistedFilters(): Promise<PersistedFilters> {
  const fuel = await AsyncStorage.getItem(STORAGE_KEYS.SELECTED_FUEL);
  const sort = await AsyncStorage.getItem(STORAGE_KEYS.SORT_ORDER);
  const favoritesOnly = await AsyncStorage.getItem(
    STORAGE_KEYS.SHOW_ONLY_FAVORITES,
  );
  const keyword = await AsyncStorage.getItem(STORAGE_KEYS.SEARCH_KEYWORD);

  return {
    selectedFuel: fuel ?? undefined,
    sortOrder: sort === 'asc' || sort === 'desc' ? sort : undefined,
    showOnlyFavorites: favoritesOnly === 'true',
    searchKeyword: keyword ?? undefined,
  };
}

export function saveSelectedFuel(fuel: string): Promise<void> {
  return AsyncStorage.setItem(STORAGE_KEYS.SELECTED_FUEL, fuel);
}

export function saveSortOrder(sort: SortOrder): Promise<void> {
  if (sort) {
    return AsyncStorage.setItem(STORAGE_KEYS.SORT_ORDER, sort);
  }
  return AsyncStorage.removeItem(STORAGE_KEYS.SORT_ORDER);
}

export function saveShowOnlyFavorites(showOnly: boolean): Promise<void> {
  return AsyncStorage.setItem(
    STORAGE_KEYS.SHOW_ONLY_FAVORITES,
    showOnly.toString(),
  );
}

export function saveSearchKeyword(keyword: string): Promise<void> {
  return AsyncStorage.setItem(STORAGE_KEYS.SEARCH_KEYWORD, keyword);
}

export function clearPersistedFilters(): Promise<void> {
  return AsyncStorage.multiRemove([
    STORAGE_KEYS.SELECTED_FUEL,
    STORAGE_KEYS.SORT_ORDER,
    STORAGE_KEYS.SHOW_ONLY_FAVORITES,
    STORAGE_KEYS.SEARCH_KEYWORD,
  ]);
}
