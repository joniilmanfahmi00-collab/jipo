import type { Category } from '@jipo/contracts';
import { loadApi } from '#lib/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch }) => {
  const categories = await loadApi<Category[]>(fetch, '/v1/categories');
  return { categories };
};
