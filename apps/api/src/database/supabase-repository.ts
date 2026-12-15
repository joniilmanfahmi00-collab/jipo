import type {
  AuthUser,
  Category,
  DiscussionDetail,
  DiscussionStatus,
  DiscussionSummary,
  MemberDirectoryEntry,
  MemberProfile,
  MemberSummary,
  ModerationAction,
  OwnDiscussionSummary,
  Reply,
  Report,
  SearchResult,
  SelfProfile,
  Tag,
} from '@jipo/contracts';
import { getAnonClient, getUserClient } from '../lib/supabase';
import { avatarUrlFor } from '../lib/avatars';
import { REPUTATION_POINTS } from './store';
import { toExcerpt } from './repository';
import type { ReportRecord } from './moderation-records';
import type { ReplyRecord } from './records';

/**
 * Implementasi repository di atas Supabase PostgreSQL + PostgREST (M2-penuh).
 *
 * Semua query memakai anon key + JWT milik user sehingga RLS menegakkan
 * otorisasi baris. Hono tetap memeriksa ownership eksplisit sebelum mutasi.
 * Tanda tangan fungsi SAMA dengan `repository.ts` (mode lokal) agar routes
 * tidak berubah — lihat `database/provider.ts`.
 */

// ---------------------------------------------------------------------------
// Baris DB (snake_case) & mapper
// ---------------------------------------------------------------------------

interface ProfileRow {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  website_url: string | null;
  github_url: string | null;
  avatar_path: string | null;
  role: AuthUser['role'];
  created_at: string;
}

interface CategoryRow {
  slug: string;
  name: string;
  description: string;
  position: number;
}

interface TagRow {
  slug: string;
  name: string;
  description: string | null;
}

interface DiscussionRow {
  id: string;
  slug: string;
  title: string;
  body: string;
  category_id: string;
  author_id: string;
  status: DiscussionStatus;
  view_count: number;
  accepted_reply_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  category?: { slug: string; name: string } | null;
  author?: { username: string; display_name: string; role: AuthUser['role'] } | null;
  tags?: Array<{ tag: { slug: string; name: string } | null }>;
}

interface ReplyRow {
  id: string;
  discussion_id: string;
  author_id: string;
  body: string;
  status: 'visible' | 'hidden';
  created_at: string;
  author?: { username: string; display_name: string; role: AuthUser['role'] } | null;
}

const DISCUSSION_SELECT = `
  id, slug, title, body, category_id, author_id, status, view_count,
  accepted_reply_id, published_at, created_at, updated_at,
  category:categories!discussions_category_id_fkey(slug,name),
  author:profiles!discussions_author_id_fkey(username,display_name,role),
  tags:discussion_tags(tag:tags!discussion_tags_tag_id_fkey(slug,name))
`;

const REPLY_SELECT = `
  id, discussion_id, author_id, body, status, created_at,
  author:profiles!replies_author_id_fkey(username,display_name,role)
`;

function mapAuthor(row: {
  username: string;
  display_name: string;
  role: AuthUser['role'];
}): MemberSummary {
  return { username: row.username, displayName: row.display_name, role: row.role };
}

function mapTags(row: DiscussionRow): Array<{ slug: string; name: string }> {
  return (row.tags ?? [])
    .map((item) => item.tag)
    .filter((tag): tag is { slug: string; name: string } => !!tag && !!tag.slug);
}

function tagSlugsOf(row: DiscussionRow): string[] {
  return mapTags(row).map((tag) => tag.slug);
}

/** Map baris Supabase ke shape DiscussionRecord agar kontrak antar-provider identik. */
function toDiscussionRecord(row: DiscussionRow): import('./records').DiscussionRecord {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    body: row.body,
    categorySlug: row.category?.slug ?? '',
    tagSlugs: tagSlugsOf(row),
    authorUsername: row.author?.username ?? '',
    status: row.status,
    viewCount: row.view_count,
    acceptedReplyId: row.accepted_reply_id,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function replyCounts(discussionIds: string[]): Promise<Map<string, number>> {
  if (discussionIds.length === 0) return new Map();
  const { data, error } = await getAnonClient()
    .from('replies')
    .select('discussion_id')
    .in('discussion_id', discussionIds)
    .eq('status', 'visible');
  if (error || !data) return new Map();
  const counts = new Map<string, number>();
  for (const row of data as Array<{ discussion_id: string }>) {
    counts.set(row.discussion_id, (counts.get(row.discussion_id) ?? 0) + 1);
  }
  return counts;
}

async function voteCounts(
  table: 'discussion_votes' | 'reply_votes',
  ids: string[],
): Promise<Map<string, number>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await getAnonClient().rpc(
    'vote_counts',
    table === 'discussion_votes'
      ? { p_discussion_ids: ids, p_reply_ids: [] }
      : { p_discussion_ids: [], p_reply_ids: ids },
  );
  if (error || !data) return new Map();
  const counts = new Map<string, number>();
  for (const row of data as Array<{ target_id: string; vote_count: number | string }>) {
    counts.set(row.target_id, Number(row.vote_count));
  }
  return counts;
}

function mapDiscussion(
  row: DiscussionRow,
  replyCount: number,
  voteCount: number,
): DiscussionSummary {
  return {
    slug: row.slug,
    title: row.title,
    excerpt: toExcerpt(row.body),
    category: {
      slug: row.category?.slug ?? '',
      name: row.category?.name ?? '',
    },
    tags: mapTags(row),
    author: row.author
      ? mapAuthor(row.author)
      : { username: '', displayName: '', role: 'member' as const },
    replyCount,
    viewCount: row.view_count,
    voteCount,
    acceptedReplyId: row.accepted_reply_id,
    publishedAt: row.published_at ?? row.created_at,
  };
}

// ---------------------------------------------------------------------------
// Read publik
// ---------------------------------------------------------------------------

export interface ListDiscussionsParams {
  limit: number;
  cursor?: { publishedAt: string; id: string } | null;
  category?: string;
  tag?: string;
  author?: string;
}

async function categoryIdForSlug(slug: string): Promise<string | null> {
  const { data } = await getAnonClient()
    .from('categories')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

async function authorIdForUsername(username: string): Promise<string | null> {
  const { data } = await getAnonClient()
    .from('profiles')
    .select('id')
    .eq('username', username)
    .maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

export async function listDiscussions(params: ListDiscussionsParams): Promise<{
  items: DiscussionSummary[];
  nextCursor: string | null;
}> {
  let query = getAnonClient()
    .from('discussions')
    .select(DISCUSSION_SELECT)
    .in('status', ['published', 'locked'])
    .not('published_at', 'is', null)
    .order('published_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(params.limit + 1);

  if (params.category) {
    const categoryId = await categoryIdForSlug(params.category);
    if (!categoryId) return { items: [], nextCursor: null };
    query = query.eq('category_id', categoryId);
  }
  if (params.author) {
    const authorId = await authorIdForUsername(params.author);
    if (!authorId) return { items: [], nextCursor: null };
    query = query.eq('author_id', authorId);
  }
  if (params.tag) {
    const { data: tagRow } = await getAnonClient()
      .from('tags')
      .select('id')
      .eq('slug', params.tag)
      .maybeSingle();
    const tagId = (tagRow as { id: string } | null)?.id;
    if (!tagId) return { items: [], nextCursor: null };
    const { data: links } = await getAnonClient()
      .from('discussion_tags')
      .select('discussion_id')
      .eq('tag_id', tagId);
    const ids = ((links ?? []) as Array<{ discussion_id: string }>).map((l) => l.discussion_id);
    if (ids.length === 0) return { items: [], nextCursor: null };
    query = query.in('id', ids);
  }
  if (params.cursor) {
    const { publishedAt, id } = params.cursor;
    query = query.or(
      `published_at.lt.${publishedAt},and(published_at.eq.${publishedAt},id.lt.${id})`,
    );
  }

  const { data, error } = await query;
  if (error || !data) return { items: [], nextCursor: null };
  const rows = data as unknown as DiscussionRow[];
  const hasMore = rows.length > params.limit;
  const page = rows.slice(0, params.limit);
  const ids = page.map((r) => r.id);
  const [replyMap, voteMap] = await Promise.all([
    replyCounts(ids),
    voteCounts('discussion_votes', ids),
  ]);
  const { encodeCursor } = await import('../lib/pagination');
  const last = page.at(-1);
  return {
    items: page.map((row) =>
      mapDiscussion(row, replyMap.get(row.id) ?? 0, voteMap.get(row.id) ?? 0),
    ),
    nextCursor:
      hasMore && last
        ? encodeCursor({ publishedAt: last.published_at as string, id: last.id })
        : null,
  };
}

export async function getDiscussionBySlug(slug: string): Promise<DiscussionDetail | null> {
  const { data, error } = await getAnonClient()
    .from('discussions')
    .select(DISCUSSION_SELECT)
    .eq('slug', slug)
    .in('status', ['published', 'locked'])
    .not('published_at', 'is', null)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as unknown as DiscussionRow;
  const [replyMap, voteMap] = await Promise.all([
    replyCounts([row.id]),
    voteCounts('discussion_votes', [row.id]),
  ]);
  const summary = mapDiscussion(row, replyMap.get(row.id) ?? 0, voteMap.get(row.id) ?? 0);
  return {
    ...summary,
    id: row.id,
    body: row.body,
    status: row.status === 'locked' ? 'locked' : 'published',
  };
}

export async function listRepliesForSlug(slug: string): Promise<Reply[] | null> {
  const discussion = await getDiscussionBySlug(slug);
  if (!discussion) return null;
  const { data: discRow } = await getAnonClient()
    .from('discussions')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();
  const discussionId = (discRow as { id: string } | null)?.id;
  if (!discussionId) return null;
  return listVisibleReplies(discussionId);
}

async function listVisibleReplies(discussionId: string): Promise<Reply[]> {
  const { data, error } = await getAnonClient()
    .from('replies')
    .select(REPLY_SELECT)
    .eq('discussion_id', discussionId)
    .eq('status', 'visible')
    .order('created_at', { ascending: true });
  if (error || !data) return [];
  const rows = data as unknown as ReplyRow[];
  const voteMap = await voteCounts(
    'reply_votes',
    rows.map((r) => r.id),
  );
  return rows.map((row) => ({
    id: row.id,
    author: row.author
      ? mapAuthor(row.author)
      : { username: '', displayName: '', role: 'member' as const },
    body: row.body,
    voteCount: voteMap.get(row.id) ?? 0,
    createdAt: row.created_at,
  }));
}

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await getAnonClient()
    .from('categories')
    .select('slug,name,description,position')
    .eq('is_active', true)
    .order('position');
  if (error || !data) return [];
  const cats = data as CategoryRow[];
  const withCounts = await Promise.all(
    cats.map(async (cat) => {
      const categoryId = await categoryIdForSlug(cat.slug);
      const { count } = await getAnonClient()
        .from('discussions')
        .select('id', { count: 'exact', head: true })
        .eq('category_id', categoryId ?? '')
        .in('status', ['published', 'locked']);
      return {
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        position: cat.position,
        discussionCount: count ?? 0,
      };
    }),
  );
  return withCounts;
}

export async function listTags(): Promise<Tag[]> {
  const { data, error } = await getAnonClient().from('tags').select('id,slug,name,description');
  if (error || !data) return [];
  const tags = data as Array<TagRow & { id: string }>;
  const withCounts = await Promise.all(
    tags.map(async (tag) => {
      const { data: links } = await getAnonClient()
        .from('discussion_tags')
        .select('discussion_id')
        .eq('tag_id', tag.id);
      const ids = ((links ?? []) as Array<{ discussion_id: string }>).map((l) => l.discussion_id);
      let count = 0;
      if (ids.length > 0) {
        const res = await getAnonClient()
          .from('discussions')
          .select('id', { count: 'exact', head: true })
          .in('id', ids)
          .in('status', ['published', 'locked']);
        count = res.count ?? 0;
      }
      return {
        slug: tag.slug,
        name: tag.name,
        description: tag.description,
        discussionCount: count,
      };
    }),
  );
  return withCounts.sort(
    (a, b) => b.discussionCount - a.discussionCount || a.name.localeCompare(b.name),
  );
}

export async function getMemberProfile(username: string): Promise<MemberProfile | null> {
  const { data, error } = await getAnonClient()
    .from('profiles')
    .select('id,username,display_name,bio,website_url,github_url,avatar_path,role,created_at')
    .eq('username', username)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as ProfileRow;
  const [reputation, badges] = await Promise.all([
    reputationTotal(row.id),
    memberBadges(row.username),
  ]);
  return {
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    avatarUrl: avatarUrlFor(row.avatar_path),
    bio: row.bio,
    websiteUrl: row.website_url,
    githubUrl: row.github_url,
    joinedAt: row.created_at,
    reputation,
    badges,
  };
}

export interface SearchParams {
  q: string;
  category?: string;
  tag?: string;
  author?: string;
  limit: number;
}

export async function searchDiscussions(params: SearchParams): Promise<SearchResult[]> {
  const query = params.q.trim();
  if (query.length === 0) return [];
  let search = getAnonClient()
    .from('discussions')
    .select(DISCUSSION_SELECT)
    .in('status', ['published', 'locked'])
    .not('published_at', 'is', null)
    .textSearch('search_vector', query, { type: 'plain' })
    .order('published_at', { ascending: false })
    .limit(params.limit);
  if (params.category) {
    const categoryId = await categoryIdForSlug(params.category);
    if (!categoryId) return [];
    search = search.eq('category_id', categoryId);
  }
  if (params.author) {
    const authorId = await authorIdForUsername(params.author);
    if (!authorId) return [];
    search = search.eq('author_id', authorId);
  }
  const { data, error } = await search;
  if (error || !data) return [];
  let rows = data as unknown as DiscussionRow[];
  if (params.tag) {
    const { data: tagRow } = await getAnonClient()
      .from('tags')
      .select('id')
      .eq('slug', params.tag)
      .maybeSingle();
    const tagId = (tagRow as { id: string } | null)?.id;
    if (!tagId) return [];
    const { data: links } = await getAnonClient()
      .from('discussion_tags')
      .select('discussion_id')
      .eq('tag_id', tagId);
    const ids = new Set(
      ((links ?? []) as Array<{ discussion_id: string }>).map((l) => l.discussion_id),
    );
    rows = rows.filter((r) => ids.has(r.id));
  }
  const ids = rows.map((r) => r.id);
  const [replyMap, voteMap] = await Promise.all([
    replyCounts(ids),
    voteCounts('discussion_votes', ids),
  ]);
  return rows.map((row) => mapDiscussion(row, replyMap.get(row.id) ?? 0, voteMap.get(row.id) ?? 0));
}

export function allSeedEmails(): string[] {
  return [];
}

// ---------------------------------------------------------------------------
// Auth & profil sendiri
// ---------------------------------------------------------------------------

export async function findMemberByEmailOrUsername(identifier: string): Promise<ProfileRow | null> {
  const normalized = identifier.toLowerCase().trim();
  const byUsername = await getAnonClient()
    .from('profiles')
    .select('id,username,display_name,bio,website_url,github_url,role,created_at')
    .eq('username', normalized)
    .maybeSingle();
  if (byUsername.data) return byUsername.data as ProfileRow;
  return null;
}

export async function isUsernameTaken(username: string): Promise<boolean> {
  const { data } = await getAnonClient()
    .from('profiles')
    .select('id')
    .eq('username', username.toLowerCase())
    .maybeSingle();
  return !!data;
}

export async function isEmailTaken(_email: string): Promise<boolean> {
  // Pengecekan email dilakukan oleh Supabase Auth saat signup.
  return false;
}

export async function getPasswordHash(_userId: string): Promise<string | null> {
  // Password dikelola Supabase Auth; backend tidak pernah melihat hash.
  return null;
}

export async function authUserFromMember(member: {
  id: string;
  username: string;
  displayName: string;
  role: AuthUser['role'];
}): Promise<AuthUser> {
  return {
    id: member.id,
    username: member.username,
    displayName: member.displayName,
    role: member.role,
  };
}

export async function setAvatarPath(
  userId: string,
  avatarPath: string | null,
  token?: string,
): Promise<ProfileRow | null> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const { data, error } = await getUserClient(token)
    .from('profiles')
    .update({ avatar_path: avatarPath })
    .eq('id', userId)
    .select('id,username,display_name,bio,website_url,github_url,avatar_path,role,created_at')
    .maybeSingle();
  if (error || !data) return null;
  return data as ProfileRow;
}

export async function getSelfProfile(
  userId: string,
  email: string | null,
): Promise<SelfProfile | null> {
  const { data, error } = await getAnonClient()
    .from('profiles')
    .select('id,username,display_name,bio,website_url,github_url,avatar_path,role,created_at')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as ProfileRow;
  const [reputation, badges] = await Promise.all([
    reputationTotal(row.id),
    memberBadges(row.username),
  ]);
  return {
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    avatarUrl: avatarUrlFor(row.avatar_path),
    bio: row.bio,
    websiteUrl: row.website_url,
    githubUrl: row.github_url,
    joinedAt: row.created_at,
    reputation,
    badges,
    id: row.id,
    email: email ?? '',
  };
}

export async function updateMemberProfile(
  userId: string,
  patch: {
    displayName?: string;
    bio?: string | null;
    websiteUrl?: string | null;
    githubUrl?: string | null;
  },
  token?: string,
): Promise<ProfileRow | null> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const body: Record<string, unknown> = {};
  if (patch.displayName !== undefined) body.display_name = patch.displayName;
  if (patch.bio !== undefined) body.bio = patch.bio;
  if (patch.websiteUrl !== undefined) body.website_url = patch.websiteUrl;
  if (patch.githubUrl !== undefined) body.github_url = patch.githubUrl;
  const { data, error } = await getUserClient(token)
    .from('profiles')
    .update(body)
    .eq('id', userId)
    .select('id,username,display_name,bio,website_url,github_url,role,created_at')
    .maybeSingle();
  if (error || !data) return null;
  return data as ProfileRow;
}

// ---------------------------------------------------------------------------
// Tulis: diskusi & balasan
// ---------------------------------------------------------------------------

export interface NewDiscussion {
  authorUsername: string;
  title: string;
  categorySlug: string;
  tagSlugs: string[];
  body: string;
  status: DiscussionStatus;
  token?: string;
}

async function ensureUniqueSlug(base: string): Promise<string> {
  const slugify = (await import('../lib/slug')).slugify;
  const first = slugify(base);
  const { data } = await getAnonClient()
    .from('discussions')
    .select('slug')
    .like('slug', `${first}%`);
  const taken = new Set(((data ?? []) as Array<{ slug: string }>).map((r) => r.slug));
  if (!taken.has(first)) return first;
  let counter = 2;
  while (taken.has(`${first}-${counter}`)) counter += 1;
  return `${first}-${counter}`;
}

export async function categoryExists(slug: string): Promise<boolean> {
  const { data } = await getAnonClient()
    .from('categories')
    .select('id')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();
  return !!data;
}

/**
 * Normalisasi input tag lalu ciptakan tag yang belum ada lewat RPC
 * SECURITY DEFINER `ensure_tag` (policy RLS tags hanya mengizinkan admin
 * menulis langsung). Balikkan slug kanonis tanpa duplikat.
 */
export async function ensureTags(inputs: string[], token?: string): Promise<string[]> {
  if (inputs.length === 0) return [];
  const client = token ? getUserClient(token) : getAnonClient();
  const slugs: string[] = [];
  for (const input of inputs) {
    const { data, error } = await client.rpc('ensure_tag', { p_name: input });
    if (error) {
      // Jangan diam-diam membuang tag anggota bila RPC gagal (mis. migration
      // 0005 belum dijalankan).
      throw new Error(`Gagal memproses tag '${input}': ${error.message}`);
    }
    const slug = typeof data === 'string' ? data : null;
    if (slug && !slugs.includes(slug)) slugs.push(slug);
  }
  return slugs;
}

export async function createDiscussion(
  input: NewDiscussion,
): Promise<import('./records').DiscussionRecord> {
  if (!input.token) throw new Error('Token diperlukan di mode supabase');
  const author = await findMemberByEmailOrUsername(input.authorUsername);
  if (!author) throw new Error('Author tidak ditemukan');
  const categoryId = await categoryIdForSlug(input.categorySlug);
  if (!categoryId) throw new Error('Kategori tidak dikenal');
  const slug = await ensureUniqueSlug(input.title);
  const now = new Date().toISOString();
  const client = getUserClient(input.token);
  const { data, error } = await client
    .from('discussions')
    .insert({
      author_id: author.id,
      category_id: categoryId,
      title: input.title,
      slug,
      body: input.body,
      status: input.status,
      published_at: input.status === 'published' ? now : null,
    })
    .select('id')
    .single();
  if (error || !data) throw new Error('Gagal membuat diskusi');
  const discussionId = (data as { id: string }).id;
  if (input.tagSlugs.length > 0) {
    const { data: tagRows } = await getAnonClient()
      .from('tags')
      .select('id')
      .in('slug', input.tagSlugs);
    const rows = ((tagRows ?? []) as Array<{ id: string }>).map((t) => ({
      discussion_id: discussionId,
      tag_id: t.id,
    }));
    if (rows.length > 0) {
      await client.from('discussion_tags').insert(rows);
    }
  }
  if (input.status === 'published') {
    await client.rpc('award_reputation', {
      p_user_id: author.id,
      p_event_type: 'discussion_published',
      p_points: REPUTATION_POINTS.discussion_published,
      p_source_type: 'discussion',
      p_source_id: discussionId,
    });
  }
  const full = await getDiscussionRowById(discussionId, input.token);
  if (!full) throw new Error('Gagal membaca diskusi');
  return toDiscussionRecord(full);
}

async function getDiscussionRowById(id: string, token?: string): Promise<DiscussionRow | null> {
  const client = token ? getUserClient(token) : getAnonClient();
  const { data, error } = await client
    .from('discussions')
    .select(DISCUSSION_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  return data as unknown as DiscussionRow;
}

export async function getDiscussionById(
  id: string,
  token?: string,
): Promise<import('./records').DiscussionRecord | null> {
  const row = await getDiscussionRowById(id, token);
  return row ? toDiscussionRecord(row) : null;
}

export async function getVisibleDiscussion(
  idOrSlug: string,
  viewer: AuthUser | null,
  token?: string,
): Promise<import('./records').DiscussionRecord | null> {
  // RLS menyembunyikan baris non-publik dari anon; pakai client user bila ada
  // agar pemilik/moderator tetap melihat kontennya.
  const client = token ? getUserClient(token) : getAnonClient();
  const { data, error } = await client
    .from('discussions')
    .select(DISCUSSION_SELECT)
    .or(`id.eq.${idOrSlug},slug.eq.${idOrSlug}`)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as unknown as DiscussionRow;
  const isPublic =
    (row.status === 'published' || row.status === 'locked') && row.published_at !== null;
  if (isPublic) return toDiscussionRecord(row);
  if (!viewer) return null;
  return toDiscussionRecord(row);
}

export async function canEditDiscussion(
  discussion: import('./records').DiscussionRecord,
  viewer: AuthUser,
): Promise<{ ok: boolean; reason?: string }> {
  if (viewer.role === 'moderator' || viewer.role === 'admin') return { ok: true };
  const profile = await findMemberByEmailOrUsername(viewer.username);
  if (!profile || discussion.authorUsername !== profile.username) {
    return { ok: false, reason: 'Hanya pemilik yang dapat mengubah diskusi ini' };
  }
  if (discussion.status === 'locked' || discussion.status === 'hidden') {
    return { ok: false, reason: 'Diskusi terkunci atau disembunyikan' };
  }
  return { ok: true };
}

export async function updateDiscussion(
  id: string,
  patch: Partial<{
    title: string;
    body: string;
    categorySlug: string;
    tagSlugs: string[];
    status: DiscussionStatus;
  }>,
  token?: string,
): Promise<import('./records').DiscussionRecord | null> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const body: Record<string, unknown> = {};
  if (patch.title !== undefined) body.title = patch.title;
  if (patch.body !== undefined) body.body = patch.body;
  if (patch.categorySlug !== undefined) {
    const categoryId = await categoryIdForSlug(patch.categorySlug);
    if (!categoryId) throw new Error('Kategori tidak dikenal');
    body.category_id = categoryId;
  }
  if (patch.status !== undefined) {
    body.status = patch.status;
    if (patch.status === 'published') {
      const current = await getDiscussionRowById(id, token);
      if (current && !current.published_at) body.published_at = new Date().toISOString();
    }
    if (patch.status === 'draft') body.published_at = null;
  }
  const client = getUserClient(token);
  const { error } = await client.from('discussions').update(body).eq('id', id);
  if (error) return null;
  if (patch.tagSlugs !== undefined) {
    await client.from('discussion_tags').delete().eq('discussion_id', id);
    if (patch.tagSlugs.length > 0) {
      const { data: tagRows } = await getAnonClient()
        .from('tags')
        .select('id')
        .in('slug', patch.tagSlugs);
      const rows = ((tagRows ?? []) as Array<{ id: string }>).map((t) => ({
        discussion_id: id,
        tag_id: t.id,
      }));
      if (rows.length > 0) await client.from('discussion_tags').insert(rows);
    }
  }
  if (patch.status === 'published') {
    const row = await getDiscussionRowById(id, token);
    if (row) {
      await client.rpc('award_reputation', {
        p_user_id: row.author_id,
        p_event_type: 'discussion_published',
        p_points: REPUTATION_POINTS.discussion_published,
        p_source_type: 'discussion',
        p_source_id: id,
      });
    }
  }
  const updated = await getDiscussionRowById(id, token);
  return updated ? toDiscussionRecord(updated) : null;
}

export async function deleteDiscussion(id: string, token?: string): Promise<boolean> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const { error } = await getUserClient(token).from('discussions').delete().eq('id', id);
  return !error;
}

export async function listOwnDiscussions(
  username: string,
  token?: string,
): Promise<OwnDiscussionSummary[]> {
  const authorId = await authorIdForUsername(username);
  if (!authorId) return [];
  const client = token ? getUserClient(token) : getAnonClient();
  const { data, error } = await client
    .from('discussions')
    .select(DISCUSSION_SELECT)
    .eq('author_id', authorId)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  const rows = data as unknown as DiscussionRow[];
  const ids = rows.map((r) => r.id);
  const [replyMap, voteMap] = await Promise.all([
    replyCounts(ids),
    voteCounts('discussion_votes', ids),
  ]);
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: toExcerpt(row.body),
    category: { slug: row.category?.slug ?? '', name: row.category?.name ?? '' },
    tags: mapTags(row),
    status: row.status,
    replyCount: replyMap.get(row.id) ?? 0,
    viewCount: row.view_count,
    voteCount: voteMap.get(row.id) ?? 0,
    acceptedReplyId: row.accepted_reply_id,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function createReply(
  discussionId: string,
  authorUsername: string,
  body: string,
  token?: string,
): Promise<ReplyRecord> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const profile = await findMemberByEmailOrUsername(authorUsername);
  if (!profile) throw new Error('Author tidak ditemukan');
  const client = getUserClient(token);
  const { data, error } = await client
    .from('replies')
    .insert({ discussion_id: discussionId, author_id: profile.id, body })
    .select('id,created_at')
    .single();
  if (error || !data) throw new Error('Gagal membuat balasan');
  const created = data as { id: string; created_at: string };
  await client.rpc('award_reputation', {
    p_user_id: profile.id,
    p_event_type: 'reply_created',
    p_points: REPUTATION_POINTS.reply_created,
    p_source_type: 'reply',
    p_source_id: created.id,
  });
  return {
    id: created.id,
    discussionId,
    authorUsername,
    body,
    status: 'visible',
    createdAt: created.created_at,
  };
}

export async function getReplyById(
  id: string,
  token?: string,
): Promise<import('./records').ReplyRecord | null> {
  const client = token ? getUserClient(token) : getAnonClient();
  const { data, error } = await client
    .from('replies')
    .select(REPLY_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as unknown as ReplyRow;
  return {
    id: row.id,
    discussionId: row.discussion_id,
    authorUsername: row.author?.username ?? '',
    body: row.body,
    status: row.status,
    createdAt: row.created_at,
  };
}

export async function canEditReply(
  reply: import('./records').ReplyRecord,
  viewer: AuthUser,
): Promise<boolean> {
  if (viewer.role === 'moderator' || viewer.role === 'admin') return true;
  const profile = await findMemberByEmailOrUsername(viewer.username);
  return !!profile && reply.authorUsername === profile.username;
}

export async function updateReply(
  id: string,
  body: string,
  token?: string,
): Promise<import('./records').ReplyRecord | null> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const client = getUserClient(token);
  const { error } = await client.from('replies').update({ body }).eq('id', id);
  if (error) return null;
  return getReplyById(id);
}

export async function deleteReply(id: string, token?: string): Promise<boolean> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const { error } = await getUserClient(token).from('replies').delete().eq('id', id);
  if (error) return false;
  await clearAcceptedReply(id);
  return true;
}

async function clearAcceptedReply(replyId: string): Promise<void> {
  const { data } = await getAnonClient()
    .from('discussions')
    .select('id')
    .eq('accepted_reply_id', replyId);
  const ids = ((data ?? []) as Array<{ id: string }>).map((d) => d.id);
  for (const discussionId of ids) {
    await getAnonClient()
      .from('discussions')
      .update({ accepted_reply_id: null })
      .eq('id', discussionId);
  }
}

// ---------------------------------------------------------------------------
// Moderasi & laporan
// ---------------------------------------------------------------------------

export async function checkReportTarget(
  targetType: 'discussion' | 'reply',
  targetId: string,
  viewer: AuthUser,
): Promise<{ ok: boolean; snapshot?: string }> {
  if (targetType === 'discussion') {
    const { data } = await getAnonClient()
      .from('discussions')
      .select('id,title,status,author_id,published_at')
      .eq('id', targetId)
      .maybeSingle();
    const row = data as { id: string; title: string; status: string; author_id: string } | null;
    if (!row) return { ok: false };
    const isPublic = row.status === 'published' || row.status === 'locked';
    if (isPublic) return { ok: true, snapshot: row.title };
    if (viewer.role === 'moderator' || viewer.role === 'admin') {
      return { ok: true, snapshot: row.title };
    }
    const profile = await findMemberByEmailOrUsername(viewer.username);
    if (profile && row.author_id === profile.id) return { ok: true, snapshot: row.title };
    return { ok: false };
  }
  const { data } = await getAnonClient()
    .from('replies')
    .select('id,body,status')
    .eq('id', targetId)
    .maybeSingle();
  const row = data as { id: string; body: string; status: string } | null;
  if (!row) return { ok: false };
  if (row.status === 'visible') return { ok: true, snapshot: row.body.slice(0, 120) };
  if (viewer.role === 'moderator' || viewer.role === 'admin') {
    return { ok: true, snapshot: row.body.slice(0, 120) };
  }
  return { ok: false };
}

export async function hasOpenReport(
  reporterUserId: string,
  targetType: 'discussion' | 'reply',
  targetId: string,
): Promise<boolean> {
  const { data } = await getAnonClient()
    .from('reports')
    .select('id')
    .eq('reporter_id', reporterUserId)
    .eq('target_type', targetType)
    .eq('target_id', targetId)
    .in('status', ['open', 'reviewing'])
    .limit(1);
  return ((data ?? []) as unknown[]).length > 0;
}

export async function createReport(input: {
  reporterUserId: string;
  token?: string;
  targetType: 'discussion' | 'reply';
  targetId: string;
  targetSnapshot: string;
  reasonCode: ReportRecord['reasonCode'];
  details: string | null;
}): Promise<{ id: string; status: string; createdAt: string } | null> {
  if (!input.token) throw new Error('Token diperlukan di mode supabase');
  const { data, error } = await getUserClient(input.token)
    .from('reports')
    .insert({
      reporter_id: input.reporterUserId,
      target_type: input.targetType,
      target_id: input.targetId,
      reason_code: input.reasonCode,
      details: input.details,
    })
    .select('id,status,created_at')
    .single();
  if (error || !data) return null;
  const created = data as unknown as { id: string; status: string; created_at: string };
  return { id: created.id, status: created.status, createdAt: created.created_at };
}

export interface ListReportsParams {
  limit: number;
  status?: ReportRecord['status'];
  cursor?: { publishedAt: string; id: string } | null;
  token?: string;
}

export async function listReports(params: ListReportsParams): Promise<{
  items: Report[];
  nextCursor: string | null;
}> {
  const client = params.token ? getUserClient(params.token) : getAnonClient();
  let query = client
    .from('reports')
    .select(
      'id,target_type,target_id,reason_code,details,status,created_at,reviewed_at,' +
        'reporter:profiles!reports_reporter_id_fkey(username),' +
        'reviewer:profiles!reports_reviewed_by_fkey(username)',
    )
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
    .limit(params.limit + 1);
  if (params.status) query = query.eq('status', params.status);
  if (params.cursor) {
    query = query.or(
      `created_at.gt.${params.cursor.publishedAt},and(created_at.eq.${params.cursor.publishedAt},id.gt.${params.cursor.id})`,
    );
  }
  const { data, error } = await query;
  if (error || !data) return { items: [], nextCursor: null };
  const rows = data as unknown as Array<{
    id: string;
    target_type: 'discussion' | 'reply';
    target_id: string;
    reason_code: Report['reasonCode'];
    details: string | null;
    status: Report['status'];
    created_at: string;
    reviewed_at: string | null;
    reporter: { username: string } | null;
    reviewer: { username: string } | null;
  }>;
  const hasMore = rows.length > params.limit;
  const page = rows.slice(0, params.limit);
  const items = await Promise.all(
    page.map(async (row) => ({
      id: row.id,
      reporterUsername: row.reporter?.username ?? '',
      targetType: row.target_type,
      targetId: row.target_id,
      targetSlug: await targetSlugFor(row.target_type, row.target_id),
      targetSnapshot: await snapshotFor(row.target_type, row.target_id),
      reasonCode: row.reason_code,
      details: row.details,
      status: row.status,
      createdAt: row.created_at,
      reviewedBy: row.reviewer?.username ?? null,
      reviewedAt: row.reviewed_at,
    })),
  );
  const { encodeCursor } = await import('../lib/pagination');
  const last = page.at(-1);
  return {
    items,
    nextCursor:
      hasMore && last ? encodeCursor({ publishedAt: last.created_at, id: last.id }) : null,
  };
}

async function targetSlugFor(
  targetType: 'discussion' | 'reply',
  targetId: string,
): Promise<string | null> {
  if (targetType === 'discussion') {
    const { data } = await getAnonClient()
      .from('discussions')
      .select('slug')
      .eq('id', targetId)
      .maybeSingle();
    return (data as { slug: string } | null)?.slug ?? null;
  }
  const { data: reply } = await getAnonClient()
    .from('replies')
    .select('discussion_id')
    .eq('id', targetId)
    .maybeSingle();
  const discussionId = (reply as { discussion_id: string } | null)?.discussion_id;
  if (!discussionId) return null;
  const { data: discussion } = await getAnonClient()
    .from('discussions')
    .select('slug')
    .eq('id', discussionId)
    .maybeSingle();
  return (discussion as { slug: string } | null)?.slug ?? null;
}

async function snapshotFor(targetType: 'discussion' | 'reply', targetId: string): Promise<string> {
  if (targetType === 'discussion') {
    const { data } = await getAnonClient()
      .from('discussions')
      .select('title')
      .eq('id', targetId)
      .maybeSingle();
    return (data as { title: string } | null)?.title ?? '(konten dihapus)';
  }
  const { data } = await getAnonClient()
    .from('replies')
    .select('body')
    .eq('id', targetId)
    .maybeSingle();
  const body = (data as { body: string } | null)?.body;
  return body ? body.slice(0, 120) : '(konten dihapus)';
}

export async function getReportView(id: string, token?: string): Promise<Report | null> {
  const { items } = await listReports({ limit: 100, token });
  return items.find((item) => item.id === id) ?? null;
}

export async function updateReportStatus(
  id: string,
  status: ReportRecord['status'],
  reviewerUserId: string,
  token?: string,
): Promise<boolean> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const { error } = await getUserClient(token)
    .from('reports')
    .update({ status, reviewed_by: reviewerUserId, reviewed_at: new Date().toISOString() })
    .eq('id', id);
  return !error;
}

export async function recordAction(input: {
  moderatorUserId: string;
  token?: string;
  targetType: ModerationAction['targetType'];
  targetId: string;
  actionType: ModerationAction['actionType'];
  reason: string;
}): Promise<{ id: string; createdAt: string } | null> {
  if (!input.token) throw new Error('Token diperlukan di mode supabase');
  const { data, error } = await getUserClient(input.token)
    .from('moderation_actions')
    .insert({
      moderator_id: input.moderatorUserId,
      target_type: input.targetType,
      target_id: input.targetId,
      action_type: input.actionType,
      reason: input.reason,
    })
    .select('id,created_at')
    .single();
  if (error || !data) return null;
  const created = data as unknown as { id: string; created_at: string };
  return { id: created.id, createdAt: created.created_at };
}

export async function listActions(limit: number, token?: string): Promise<ModerationAction[]> {
  const client = token ? getUserClient(token) : getAnonClient();
  const { data, error } = await client
    .from('moderation_actions')
    .select(
      'id,target_type,target_id,action_type,reason,created_at,' +
        'moderator:profiles!moderation_actions_moderator_id_fkey(username)',
    )
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return (
    data as unknown as Array<{
      id: string;
      target_type: ModerationAction['targetType'];
      target_id: string;
      action_type: ModerationAction['actionType'];
      reason: string;
      created_at: string;
      moderator: { username: string } | null;
    }>
  ).map((row) => ({
    id: row.id,
    moderatorUsername: row.moderator?.username ?? '',
    targetType: row.target_type,
    targetId: row.target_id,
    actionType: row.action_type,
    reason: row.reason,
    createdAt: row.created_at,
  }));
}

export async function moderateDiscussionStatus(
  id: string,
  status: 'published' | 'locked' | 'hidden',
  token?: string,
): Promise<boolean> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const { error } = await getUserClient(token).from('discussions').update({ status }).eq('id', id);
  return !error;
}

export async function moderateReplyStatus(
  id: string,
  status: 'visible' | 'hidden',
  token?: string,
): Promise<boolean> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const { error } = await getUserClient(token).from('replies').update({ status }).eq('id', id);
  if (error) return false;
  if (status === 'hidden') await clearAcceptedReply(id);
  return true;
}

export async function setMemberRole(
  userId: string,
  role: AuthUser['role'],
  token?: string,
): Promise<{ username: string; role: AuthUser['role'] } | null> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const { data, error } = await getUserClient(token)
    .from('profiles')
    .update({ role })
    .eq('id', userId)
    .select('username,role')
    .maybeSingle();
  if (error || !data) return null;
  return data as { username: string; role: AuthUser['role'] };
}

export async function findMemberByUsernameStrict(username: string): Promise<ProfileRow | null> {
  const { data } = await getAnonClient()
    .from('profiles')
    .select('id,username,display_name,bio,website_url,github_url,role,created_at')
    .eq('username', username)
    .maybeSingle();
  return (data as ProfileRow | null) ?? null;
}

// ---------------------------------------------------------------------------
// Engagement: vote, bookmark, accepted, reputasi, direktori
// ---------------------------------------------------------------------------

export async function discussionVoteCount(discussionId: string): Promise<number> {
  const map = await voteCounts('discussion_votes', [discussionId]);
  return map.get(discussionId) ?? 0;
}

export async function replyVoteCount(replyId: string): Promise<number> {
  const map = await voteCounts('reply_votes', [replyId]);
  return map.get(replyId) ?? 0;
}

export async function hasDiscussionVoted(
  userId: string,
  discussionId: string,
  token?: string,
): Promise<boolean> {
  if (!token) return false;
  const { data } = await getUserClient(token)
    .from('discussion_votes')
    .select('user_id')
    .eq('user_id', userId)
    .eq('discussion_id', discussionId)
    .maybeSingle();
  return !!data;
}

export async function hasReplyVoted(
  userId: string,
  replyId: string,
  token?: string,
): Promise<boolean> {
  if (!token) return false;
  const { data } = await getUserClient(token)
    .from('reply_votes')
    .select('user_id')
    .eq('user_id', userId)
    .eq('reply_id', replyId)
    .maybeSingle();
  return !!data;
}

export async function setDiscussionVote(
  userId: string,
  discussionId: string,
  token?: string,
): Promise<number> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  await getUserClient(token)
    .from('discussion_votes')
    .upsert(
      { user_id: userId, discussion_id: discussionId },
      { onConflict: 'user_id,discussion_id' },
    );
  return discussionVoteCount(discussionId);
}

export async function removeDiscussionVote(
  userId: string,
  discussionId: string,
  token?: string,
): Promise<number> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  await getUserClient(token)
    .from('discussion_votes')
    .delete()
    .eq('user_id', userId)
    .eq('discussion_id', discussionId);
  return discussionVoteCount(discussionId);
}

export async function setReplyVote(
  userId: string,
  replyId: string,
  token?: string,
): Promise<number> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  await getUserClient(token)
    .from('reply_votes')
    .upsert({ user_id: userId, reply_id: replyId }, { onConflict: 'user_id,reply_id' });
  return replyVoteCount(replyId);
}

export async function removeReplyVote(
  userId: string,
  replyId: string,
  token?: string,
): Promise<number> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  await getUserClient(token)
    .from('reply_votes')
    .delete()
    .eq('user_id', userId)
    .eq('reply_id', replyId);
  return replyVoteCount(replyId);
}

export async function hasBookmark(
  userId: string,
  discussionId: string,
  token?: string,
): Promise<boolean> {
  if (!token) return false;
  const { data } = await getUserClient(token)
    .from('bookmarks')
    .select('user_id')
    .eq('user_id', userId)
    .eq('discussion_id', discussionId)
    .maybeSingle();
  return !!data;
}

export async function setBookmark(
  userId: string,
  discussionId: string,
  token?: string,
): Promise<void> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  await getUserClient(token)
    .from('bookmarks')
    .upsert(
      { user_id: userId, discussion_id: discussionId },
      { onConflict: 'user_id,discussion_id' },
    );
}

export async function removeBookmark(
  userId: string,
  discussionId: string,
  token?: string,
): Promise<void> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  await getUserClient(token)
    .from('bookmarks')
    .delete()
    .eq('user_id', userId)
    .eq('discussion_id', discussionId);
}

export async function listBookmarks(
  username: string,
  token?: string,
): Promise<DiscussionSummary[]> {
  const authorId = await authorIdForUsername(username);
  if (!authorId || !token) return [];
  const { data, error } = await getUserClient(token)
    .from('bookmarks')
    .select(
      `discussion_id, discussion:discussions!bookmarks_discussion_id_fkey(${DISCUSSION_SELECT})`,
    )
    .eq('user_id', authorId);
  if (error || !data) return [];
  const rows = (data as unknown as Array<{ discussion: DiscussionRow | null }>)
    .map((r) => r.discussion)
    .filter(
      (d): d is DiscussionRow =>
        !!d && (d.status === 'published' || d.status === 'locked') && d.published_at !== null,
    );
  const ids = rows.map((r) => r.id);
  const [replyMap, voteMap] = await Promise.all([
    replyCounts(ids),
    voteCounts('discussion_votes', ids),
  ]);
  return rows.map((row) => mapDiscussion(row, replyMap.get(row.id) ?? 0, voteMap.get(row.id) ?? 0));
}

export async function canAcceptAnswer(
  discussion: import('./records').DiscussionRecord,
  viewer: AuthUser,
): Promise<{ ok: boolean; reason?: string }> {
  if (viewer.role === 'moderator' || viewer.role === 'admin') return { ok: true };
  const profile = await findMemberByEmailOrUsername(viewer.username);
  if (!profile || discussion.authorUsername !== profile.username) {
    return {
      ok: false,
      reason: 'Hanya pemilik diskusi atau moderator yang dapat menandai jawaban',
    };
  }
  return { ok: true };
}

export async function setAcceptedReply(
  discussionId: string,
  replyId: string | null,
  markerUserId: string,
  token?: string,
): Promise<import('./records').DiscussionRecord | null> {
  if (!token) throw new Error('Token diperlukan di mode supabase');
  const client = getUserClient(token);
  if (replyId !== null) {
    const { data: reply } = await client
      .from('replies')
      .select('id,discussion_id,author_id,status')
      .eq('id', replyId)
      .maybeSingle();
    const row = reply as {
      id: string;
      discussion_id: string;
      author_id: string;
      status: string;
    } | null;
    if (!row || row.discussion_id !== discussionId || row.status !== 'visible') return null;
  }
  const { error } = await client
    .from('discussions')
    .update({ accepted_reply_id: replyId })
    .eq('id', discussionId);
  if (error) return null;
  if (replyId !== null) {
    const { data: reply } = await getAnonClient()
      .from('replies')
      .select('author_id')
      .eq('id', replyId)
      .maybeSingle();
    const replyAuthorId = (reply as { author_id: string } | null)?.author_id;
    if (replyAuthorId) {
      await client.rpc('award_reputation', {
        p_user_id: replyAuthorId,
        p_event_type: 'reply_accepted',
        p_points: REPUTATION_POINTS.reply_accepted,
        p_source_type: 'reply',
        p_source_id: replyId,
      });
      if (markerUserId !== replyAuthorId) {
        await client.rpc('award_reputation', {
          p_user_id: markerUserId,
          p_event_type: 'accept_given',
          p_points: REPUTATION_POINTS.accept_given,
          p_source_type: 'discussion',
          p_source_id: discussionId,
        });
      }
    }
  }
  const updated = await getDiscussionRowById(discussionId, token);
  return updated ? toDiscussionRecord(updated) : null;
}

export async function reputationTotal(userId: string): Promise<number> {
  const { data, error } = await getAnonClient().rpc('reputation_of', { p_user_id: userId });
  if (error) return 0;
  return Number(data ?? 0);
}

export async function memberBadges(username: string): Promise<string[]> {
  const authorId = await authorIdForUsername(username);
  if (!authorId) return [];
  const badges: string[] = [];
  const [{ count: publishedCount }, { count: replyCount }] = await Promise.all([
    getAnonClient()
      .from('discussions')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', authorId)
      .neq('status', 'draft'),
    getAnonClient()
      .from('replies')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', authorId)
      .eq('status', 'visible'),
  ]);
  if ((publishedCount ?? 0) >= 1) badges.push('penanya');
  if ((replyCount ?? 0) >= 1) badges.push('penjawab');
  if ((replyCount ?? 0) >= 5) badges.push('kontributor');
  const { data: accepted } = await getAnonClient()
    .from('discussions')
    .select('id,accepted_reply_id')
    .not('accepted_reply_id', 'is', null)
    .limit(200);
  const acceptedIds = ((accepted ?? []) as Array<{ accepted_reply_id: string }>).map(
    (d) => d.accepted_reply_id,
  );
  if (acceptedIds.length > 0) {
    const { data: ownAccepted } = await getAnonClient()
      .from('replies')
      .select('id')
      .eq('author_id', authorId)
      .in('id', acceptedIds)
      .limit(1);
    if (((ownAccepted ?? []) as unknown[]).length > 0) badges.push('solusi-diterima');
  }
  const { data: ownDiscussions } = await getAnonClient()
    .from('discussions')
    .select('id')
    .eq('author_id', authorId)
    .limit(100);
  const ownIds = ((ownDiscussions ?? []) as Array<{ id: string }>).map((d) => d.id);
  if (ownIds.length > 0) {
    const { count: popularReplies } = await getAnonClient()
      .from('replies')
      .select('discussion_id', { count: 'exact', head: true })
      .in('discussion_id', ownIds)
      .eq('status', 'visible')
      .limit(5);
    void popularReplies;
    const { data: perDiscussion } = await getAnonClient()
      .from('replies')
      .select('discussion_id')
      .in('discussion_id', ownIds)
      .eq('status', 'visible')
      .limit(500);
    const perCount = new Map<string, number>();
    for (const r of (perDiscussion ?? []) as Array<{ discussion_id: string }>) {
      perCount.set(r.discussion_id, (perCount.get(r.discussion_id) ?? 0) + 1);
    }
    if ([...perCount.values()].some((c) => c >= 5)) badges.push('diskusi-populer');
  }
  return badges;
}

export async function listMembers(limit: number): Promise<MemberDirectoryEntry[]> {
  const { data, error } = await getAnonClient().rpc('member_directory_stats');
  if (error || !data) return [];
  const rows = data as Array<{
    username: string;
    display_name: string;
    role: AuthUser['role'];
    reputation: number | string;
    discussion_count: number | string;
    reply_count: number | string;
    joined_at: string;
  }>;
  return rows.slice(0, limit).map((row) => ({
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    reputation: Number(row.reputation),
    discussionCount: Number(row.discussion_count),
    replyCount: Number(row.reply_count),
    joinedAt: row.joined_at,
  }));
}
