import type { DiscussionSummary, Tag } from '@jipo/contracts';
import { error } from '@sveltejs/kit';
import { loadApi, loadApiPage } from '#lib/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, url }) => {
  const cursor = url.searchParams.get('cursor') ?? undefined;

  const [tags, page] = await Promise.all([
    loadApi<Tag[]>(fetch, '/v1/tags'),
    loadApiPage<DiscussionSummary[]>(fetch, '/v1/discussions', {
      limit: 10,
      tag: params.slug,
      cursor,
    }),
  ]);

  const tag = tags.find((item) => item.slug === params.slug);
  if (!tag) throw error(404, 'Tag tidak ditemukan');

  return {
    tag,
    discussions: page.items,
    nextHref: page.nextCursor ? `/tags/${tag.slug}?cursor=${page.nextCursor}` : null,
    latestHref: `/tags/${tag.slug}`,
  };
};
