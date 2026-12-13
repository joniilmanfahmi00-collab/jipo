import type { Tag } from '@jipo/contracts';
import { loadApi } from '#lib/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch }) => {
  const tags = await loadApi<Tag[]>(fetch, '/v1/tags');
  return { tags };
};
