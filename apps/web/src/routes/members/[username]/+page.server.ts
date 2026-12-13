import type { DiscussionSummary, MemberProfile } from '@jipo/contracts';
import { loadApi } from '#lib/api';
import { formatDate } from '#lib/format';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params }) => {
  const profile = await loadApi<MemberProfile>(fetch, `/v1/members/${params.username}`);
  const contributions = await loadApi<DiscussionSummary[]>(fetch, '/v1/discussions', {
    author: params.username,
    limit: 50,
  });

  return { profile, contributions, joinedAtLabel: formatDate(profile.joinedAt) };
};
