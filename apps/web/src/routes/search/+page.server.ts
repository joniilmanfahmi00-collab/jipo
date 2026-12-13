import type { SearchResult } from '@jipo/contracts';
import { MAX_SEARCH_LENGTH, MIN_SEARCH_LENGTH } from '@jipo/contracts';
import { loadApi } from '#lib/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, url }) => {
  const q = url.searchParams.get('q')?.trim() ?? '';
  const category = url.searchParams.get('category') ?? undefined;

  let results: SearchResult[] = [];
  let errorMessage: string | null = null;

  if (q.length > 0) {
    if (q.length < MIN_SEARCH_LENGTH) {
      errorMessage = `Masukkan minimal ${MIN_SEARCH_LENGTH} karakter.`;
    } else if (q.length > MAX_SEARCH_LENGTH) {
      errorMessage = `Maksimal ${MAX_SEARCH_LENGTH} karakter.`;
    } else {
      results = await loadApi<SearchResult[]>(fetch, '/v1/search', { q, category, limit: 20 });
    }
  }

  return { q, results, errorMessage };
};
