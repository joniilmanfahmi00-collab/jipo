import type { Category, DiscussionSummary } from '@jipo/contracts';
import { loadApi } from '#lib/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch }) => {
  const [latest, pool, categories] = await Promise.all([
    loadApi<DiscussionSummary[]>(fetch, '/v1/discussions', { limit: 5 }),
    loadApi<DiscussionSummary[]>(fetch, '/v1/discussions', { limit: 50 }),
    loadApi<Category[]>(fetch, '/v1/categories'),
  ]);

  const popular = [...pool]
    .sort((a, b) => b.replyCount - a.replyCount || b.viewCount - a.viewCount)
    .slice(0, 5);

  return { latest, popular, categories };
};
