import type { MemberDirectoryEntry } from '@jipo/contracts';
import { loadApi } from '#lib/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch }) => {
  const members = await loadApi<MemberDirectoryEntry[]>(fetch, '/v1/members', { limit: 50 });
  return { members };
};
