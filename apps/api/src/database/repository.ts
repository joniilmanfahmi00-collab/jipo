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
import { REPUTATION_POINTS, getStore, resetStore, voteKey } from './store';
import { avatarUrlFor } from '../lib/avatars';
import type {
  ModerationActionRecord,
  ReportRecord,
  ReputationEventRecord,
} from './moderation-records';
import type { DiscussionRecord, MemberRecord, ReplyRecord } from './records';
import { compareCursorOrder, encodeCursor, type CursorPayload } from '../lib/pagination';
import { slugify } from '../lib/slug';

export { resetStore };

/**
 * Repository lokal berbasis store in-memory.
 * Semua query read meniru filter SQL + RLS: konten draft/hidden tidak boleh
 * keluar dari endpoint publik.
 */

const PUBLIC_STATUSES = new Set(['published', 'locked']);

type PublicDiscussion = DiscussionRecord & { publishedAt: string };

function isPublicDiscussion(discussion: DiscussionRecord): discussion is PublicDiscussion {
  return PUBLIC_STATUSES.has(discussion.status) && discussion.publishedAt !== null;
}

function findMemberByUsername(username: string): MemberRecord | undefined {
  return getStore().members.find((member) => member.username === username);
}

function findMemberById(id: string): MemberRecord | undefined {
  return getStore().members.find((member) => member.id === id);
}

export function findMemberByEmailOrUsername(identifier: string): MemberRecord | undefined {
  const normalized = identifier.toLowerCase().trim();
  const store = getStore();
  const byEmail = store.emailToUserId.get(normalized);
  if (byEmail) return store.members.find((member) => member.id === byEmail);
  return store.members.find((member) => member.username === normalized);
}

function toMemberSummary(member: MemberRecord): MemberSummary {
  return {
    username: member.username,
    displayName: member.displayName,
    role: member.role,
    avatarUrl: avatarUrlFor(member.avatarPath),
  };
}

function toSelfProfile(member: MemberRecord): SelfProfile {
  return {
    ...toMemberSummary(member),
    avatarUrl: avatarUrlFor(member.avatarPath),
    id: member.id,
    bio: member.bio,
    websiteUrl: member.websiteUrl,
    githubUrl: member.githubUrl,
    joinedAt: member.joinedAt,
    reputation: reputationTotal(member.id),
    badges: memberBadges(member.username),
    email: getStore().credentials.get(member.id)?.email ?? member.email,
  };
}

export function toExcerpt(body: string, maxLength = 180): string {
  const plain = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_>#~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length <= maxLength ? plain : `${plain.slice(0, maxLength).trimEnd()}…`;
}

function visibleRepliesFor(discussionId: string): ReplyRecord[] {
  return getStore()
    .replies.filter((reply) => reply.discussionId === discussionId && reply.status === 'visible')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function toReply(reply: ReplyRecord): Reply | null {
  const author = findMemberByUsername(reply.authorUsername);
  if (!author) return null;
  return {
    id: reply.id,
    author: toMemberSummary(author),
    body: reply.body,
    voteCount: replyVoteCount(reply.id),
    createdAt: reply.createdAt,
  };
}

export function discussionVoteCount(discussionId: string): number {
  let count = 0;
  for (const key of getStore().discussionVotes) {
    if (key.endsWith(`:${discussionId}`)) count += 1;
  }
  return count;
}

export function replyVoteCount(replyId: string): number {
  let count = 0;
  for (const key of getStore().replyVotes) {
    if (key.endsWith(`:${replyId}`)) count += 1;
  }
  return count;
}

export function reputationTotal(userId: string): number {
  return getStore()
    .reputationEvents.filter((event) => event.userId === userId)
    .reduce((sum, event) => sum + event.pointsDelta, 0);
}

/** Badge turunan M4 (lihat ADR-014). */
export function memberBadges(username: string): string[] {
  const store = getStore();
  const badges: string[] = [];
  const publishedCount = store.discussions.filter(
    (d) => d.authorUsername === username && d.status !== 'draft',
  ).length;
  const visibleReplies = store.replies.filter(
    (r) => r.authorUsername === username && r.status === 'visible',
  );
  const acceptedCount = store.discussions.filter((d) => {
    if (!d.acceptedReplyId) return false;
    const accepted = store.replies.find((r) => r.id === d.acceptedReplyId);
    return accepted?.authorUsername === username;
  }).length;
  const popular = store.discussions.some(
    (d) =>
      d.authorUsername === username &&
      store.replies.filter((r) => r.discussionId === d.id && r.status === 'visible').length >= 5,
  );
  if (publishedCount >= 1) badges.push('penanya');
  if (visibleReplies.length >= 1) badges.push('penjawab');
  if (visibleReplies.length >= 5) badges.push('kontributor');
  if (acceptedCount >= 1) badges.push('solusi-diterima');
  if (popular) badges.push('diskusi-populer');
  return badges;
}

function categoryName(slug: string): string {
  return getStore().categories.find((item) => item.slug === slug)?.name ?? slug;
}

function tagName(slug: string): string {
  return getStore().tags.find((tag) => tag.slug === slug)?.name ?? slug;
}

function toSummary(discussion: PublicDiscussion): DiscussionSummary {
  const author = findMemberByUsername(discussion.authorUsername);
  return {
    slug: discussion.slug,
    title: discussion.title,
    excerpt: toExcerpt(discussion.body),
    category: {
      slug: discussion.categorySlug,
      name: categoryName(discussion.categorySlug),
    },
    tags: discussion.tagSlugs.map((slug) => ({ slug, name: tagName(slug) })),
    author: author
      ? toMemberSummary(author)
      : {
          username: discussion.authorUsername,
          displayName: discussion.authorUsername,
          role: 'member',
        },
    replyCount: visibleRepliesFor(discussion.id).length,
    viewCount: discussion.viewCount,
    voteCount: discussionVoteCount(discussion.id),
    acceptedReplyId: discussion.acceptedReplyId,
    publishedAt: discussion.publishedAt,
  };
}

function toOwnSummary(discussion: DiscussionRecord): OwnDiscussionSummary {
  return {
    id: discussion.id,
    slug: discussion.slug,
    title: discussion.title,
    excerpt: toExcerpt(discussion.body),
    category: {
      slug: discussion.categorySlug,
      name: categoryName(discussion.categorySlug),
    },
    tags: discussion.tagSlugs.map((slug) => ({ slug, name: tagName(slug) })),
    status: discussion.status,
    replyCount: visibleRepliesFor(discussion.id).length,
    viewCount: discussion.viewCount,
    voteCount: discussionVoteCount(discussion.id),
    acceptedReplyId: discussion.acceptedReplyId,
    publishedAt: discussion.publishedAt,
    createdAt: discussion.createdAt,
    updatedAt: discussion.updatedAt,
  };
}

function publicDiscussions(): PublicDiscussion[] {
  return getStore()
    .discussions.filter(isPublicDiscussion)
    .sort((a, b) => {
      if (a.publishedAt !== b.publishedAt) return b.publishedAt.localeCompare(a.publishedAt);
      return b.id.localeCompare(a.id);
    });
}

export interface ListDiscussionsParams {
  limit: number;
  cursor?: CursorPayload | null;
  category?: string;
  tag?: string;
  author?: string;
}

export function listDiscussions(params: ListDiscussionsParams): {
  items: DiscussionSummary[];
  nextCursor: string | null;
} {
  let items = publicDiscussions();

  if (params.category) {
    items = items.filter((discussion) => discussion.categorySlug === params.category);
  }
  if (params.tag) {
    items = items.filter((discussion) => discussion.tagSlugs.includes(params.tag as string));
  }
  if (params.author) {
    items = items.filter((discussion) => discussion.authorUsername === params.author);
  }
  if (params.cursor) {
    const cursor = params.cursor;
    items = items.filter((discussion) => compareCursorOrder(discussion, cursor) > 0);
  }

  const page = items.slice(0, params.limit);
  const hasMore = items.length > params.limit;
  const last = page.at(-1);

  return {
    items: page.map(toSummary),
    nextCursor:
      hasMore && last ? encodeCursor({ publishedAt: last.publishedAt, id: last.id }) : null,
  };
}

export function getDiscussionBySlug(slug: string): DiscussionDetail | null {
  const discussion = publicDiscussions().find((item) => item.slug === slug);
  if (!discussion) return null;
  const summary = toSummary(discussion);
  return {
    ...summary,
    id: discussion.id,
    body: discussion.body,
    status: discussion.status === 'locked' ? 'locked' : 'published',
  };
}

export function listRepliesForSlug(slug: string): Reply[] | null {
  const discussion = publicDiscussions().find((item) => item.slug === slug);
  if (!discussion) return null;
  return visibleRepliesFor(discussion.id)
    .map(toReply)
    .filter((reply): reply is Reply => reply !== null);
}

export function listCategories(): Category[] {
  return getStore()
    .categories.filter((category) => category.isActive)
    .sort((a, b) => a.position - b.position)
    .map((category) => ({
      slug: category.slug,
      name: category.name,
      description: category.description,
      position: category.position,
      discussionCount: publicDiscussions().filter(
        (discussion) => discussion.categorySlug === category.slug,
      ).length,
    }));
}

export function listTags(): Tag[] {
  return getStore()
    .tags.map((tag) => ({
      slug: tag.slug,
      name: tag.name,
      description: tag.description,
      discussionCount: publicDiscussions().filter((discussion) =>
        discussion.tagSlugs.includes(tag.slug),
      ).length,
    }))
    .sort((a, b) => b.discussionCount - a.discussionCount || a.name.localeCompare(b.name));
}

export function getMemberProfile(username: string): MemberProfile | null {
  const member = findMemberByUsername(username);
  if (!member) return null;
  return {
    ...toMemberSummary(member),
    avatarUrl: avatarUrlFor(member.avatarPath),
    bio: member.bio,
    websiteUrl: member.websiteUrl,
    githubUrl: member.githubUrl,
    joinedAt: member.joinedAt,
    reputation: reputationTotal(member.id),
    badges: memberBadges(member.username),
  };
}

export interface SearchParams {
  q: string;
  category?: string;
  tag?: string;
  author?: string;
  limit: number;
}

export function searchDiscussions(params: SearchParams): SearchResult[] {
  const query = params.q.trim().toLowerCase();
  if (query.length === 0) return [];

  const tagNames = new Map(getStore().tags.map((tag) => [tag.slug, tag.name.toLowerCase()]));

  return publicDiscussions()
    .filter((discussion) => {
      if (params.category && discussion.categorySlug !== params.category) return false;
      if (params.tag && !discussion.tagSlugs.includes(params.tag)) return false;
      if (params.author && discussion.authorUsername !== params.author) return false;
      // Pencocokan multi-istilah (AND): semua kata harus muncul. Di Supabase,
      // query ini dilayani index GIN `discussions_search_idx`.
      const terms = query.split(/\s+/).filter((term) => term.length > 0);
      const haystack = [
        discussion.title,
        discussion.body,
        ...discussion.tagSlugs.map((slug) => tagNames.get(slug) ?? slug),
      ]
        .join(' ')
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    })
    .slice(0, params.limit)
    .map(toSummary);
}

/** Dipakai test untuk memastikan tidak ada data privat yang bocor. */
export function allSeedEmails(): string[] {
  return getStore().members.map((member) => member.email);
}

// ---------------------------------------------------------------------------
// Write operations (M2)
// ---------------------------------------------------------------------------

export interface CreateMemberInput {
  username: string;
  displayName: string;
  email: string;
  passwordHash: string;
}

export function isUsernameTaken(username: string): boolean {
  return getStore().members.some((member) => member.username === username.toLowerCase());
}

export function isEmailTaken(email: string): boolean {
  return getStore().emailToUserId.has(email.toLowerCase());
}

export function createMember(input: CreateMemberInput): MemberRecord {
  const store = getStore();
  const now = new Date().toISOString();
  const member: MemberRecord = {
    id: crypto.randomUUID(),
    username: input.username.toLowerCase(),
    displayName: input.displayName,
    email: input.email.toLowerCase(),
    bio: null,
    websiteUrl: null,
    githubUrl: null,
    avatarPath: null,
    role: 'member',
    joinedAt: now,
  };
  store.members.push(member);
  store.credentials.set(member.id, {
    userId: member.id,
    email: member.email,
    passwordHash: input.passwordHash,
  });
  store.emailToUserId.set(member.email, member.id);
  return member;
}

export function getPasswordHash(userId: string): string | null {
  return getStore().credentials.get(userId)?.passwordHash ?? null;
}

export function setPasswordHash(userId: string, passwordHash: string): boolean {
  const record = getStore().credentials.get(userId);
  if (!record) return false;
  record.passwordHash = passwordHash;
  return true;
}

export function updateMemberProfile(
  userId: string,
  patch: {
    displayName?: string;
    bio?: string | null;
    websiteUrl?: string | null;
    githubUrl?: string | null;
  },
  _token?: string,
): MemberRecord | null {
  const member = findMemberById(userId);
  if (!member) return null;
  if (patch.displayName !== undefined) member.displayName = patch.displayName;
  if (patch.bio !== undefined) member.bio = patch.bio;
  if (patch.websiteUrl !== undefined) member.websiteUrl = patch.websiteUrl;
  if (patch.githubUrl !== undefined) member.githubUrl = patch.githubUrl;
  return member;
}

export function toAuthUser(member: MemberRecord): AuthUser {
  return toMemberSummary(member) as AuthUser & { id?: string } as AuthUser;
}

export function authUserFromMember(member: MemberRecord): AuthUser {
  return {
    id: member.id,
    username: member.username,
    displayName: member.displayName,
    role: member.role,
    avatarUrl: avatarUrlFor(member.avatarPath),
  };
}

export function setAvatarPath(
  userId: string,
  avatarPath: string | null,
  _token?: string,
): MemberRecord | null {
  const member = findMemberById(userId);
  if (!member) return null;
  member.avatarPath = avatarPath;
  return member;
}

export function getSelfProfile(userId: string, _email?: string | null): SelfProfile | null {
  const member = findMemberById(userId);
  if (!member) return null;
  return toSelfProfile(member);
}

function uniqueSlug(base: string): string {
  const store = getStore();
  const taken = new Set(store.discussions.map((discussion) => discussion.slug));
  const first = slugify(base);
  if (!taken.has(first)) return first;
  let counter = 2;
  while (taken.has(`${first}-${counter}`)) counter += 1;
  return `${first}-${counter}`;
}

export interface NewDiscussion {
  authorUsername: string;
  title: string;
  categorySlug: string;
  tagSlugs: string[];
  body: string;
  status: DiscussionStatus;
  token?: string;
}

export function categoryExists(slug: string): boolean {
  return getStore().categories.some((category) => category.slug === slug && category.isActive);
}

export function normalizeTag(input: string): { slug: string; name: string } | null {
  const name = input.trim().replace(/^#+/, '').replace(/\s+/g, ' ').slice(0, 40);
  if (!name) return null;
  const slug = name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (!slug) return null;
  return { slug, name };
}

/**
 * Normalisasi input tag anggota lalu ciptakan tag yang can aya.
 * Tag nyaéta éntitas komunitas: nami tampilan dipikagaduh ti nu mimiti nyieun.
 * Balikkeun slug kanonis (tanpa duplikat).
 */
export function ensureTags(inputs: string[], _token?: string): string[] {
  const store = getStore();
  const slugs: string[] = [];
  for (const input of inputs) {
    const normalized = normalizeTag(input);
    if (!normalized) continue;
    if (!store.tags.some((tag) => tag.slug === normalized.slug)) {
      store.tags.push({ slug: normalized.slug, name: normalized.name, description: null });
    }
    if (!slugs.includes(normalized.slug)) slugs.push(normalized.slug);
  }
  return slugs;
}

export function createDiscussion(input: NewDiscussion): DiscussionRecord {
  const store = getStore();
  const now = new Date().toISOString();
  const isPublished = input.status === 'published';
  const discussion: DiscussionRecord = {
    id: crypto.randomUUID(),
    slug: uniqueSlug(input.title),
    title: input.title,
    body: input.body,
    categorySlug: input.categorySlug,
    tagSlugs: [...new Set(input.tagSlugs)],
    authorUsername: input.authorUsername,
    status: input.status,
    viewCount: 0,
    acceptedReplyId: null,
    publishedAt: isPublished ? now : null,
    createdAt: now,
    updatedAt: now,
  };
  store.discussions.push(discussion);
  if (isPublished) {
    const author = findMemberByUsername(input.authorUsername);
    if (author) {
      addReputationEvent(author.id, 'discussion_published', 'discussion', discussion.id);
    }
  }
  return discussion;
}

export function getDiscussionById(id: string, _token?: string): DiscussionRecord | null {
  return getStore().discussions.find((discussion) => discussion.id === id) ?? null;
}

/** Diskusi yang boleh dilihat viewer: publik, milik sendiri, atau moderator. */
export function getVisibleDiscussion(
  idOrSlug: string,
  viewer: AuthUser | null,
  _token?: string,
): DiscussionRecord | null {
  const store = getStore();
  const discussion =
    store.discussions.find((item) => item.id === idOrSlug || item.slug === idOrSlug) ?? null;
  if (!discussion) return null;
  if (isPublicDiscussion(discussion)) return discussion;
  if (!viewer) return null;
  if (viewer.role === 'moderator' || viewer.role === 'admin') return discussion;
  const owner = findMemberById(viewer.id);
  if (owner && discussion.authorUsername === owner.username) return discussion;
  return null;
}

export function canEditDiscussion(
  discussion: DiscussionRecord,
  viewer: AuthUser,
): { ok: boolean; reason?: string } {
  if (viewer.role === 'moderator' || viewer.role === 'admin') return { ok: true };
  const owner = findMemberById(viewer.id);
  if (!owner || discussion.authorUsername !== owner.username) {
    return { ok: false, reason: 'Hanya pemilik yang dapat mengubah diskusi ini' };
  }
  if (discussion.status === 'locked' || discussion.status === 'hidden') {
    return { ok: false, reason: 'Diskusi terkunci atau disembunyikan' };
  }
  return { ok: true };
}

export function updateDiscussion(
  id: string,
  patch: Partial<Pick<DiscussionRecord, 'title' | 'body' | 'categorySlug' | 'tagSlugs' | 'status'>>,
  _token?: string,
): DiscussionRecord | null {
  const discussion = getDiscussionById(id);
  if (!discussion) return null;
  if (patch.title !== undefined) discussion.title = patch.title;
  if (patch.body !== undefined) discussion.body = patch.body;
  if (patch.categorySlug !== undefined) discussion.categorySlug = patch.categorySlug;
  if (patch.tagSlugs !== undefined) discussion.tagSlugs = [...new Set(patch.tagSlugs)];
  if (patch.status !== undefined) {
    if (patch.status === 'published' && discussion.publishedAt === null) {
      discussion.publishedAt = new Date().toISOString();
      // Terbit dari draft ikut diberi poin (dedupe per sumber menjaga idempotensi).
      const author = findMemberByUsername(discussion.authorUsername);
      if (author) {
        addReputationEvent(author.id, 'discussion_published', 'discussion', discussion.id);
      }
    }
    if (patch.status === 'draft') discussion.publishedAt = null;
    discussion.status = patch.status;
  }
  // Slug sengaja stabil (tidak berubah saat judul diubah) demi URL permanen.
  discussion.updatedAt = new Date().toISOString();
  return discussion;
}

export function deleteDiscussion(id: string, _token?: string): boolean {
  const store = getStore();
  const index = store.discussions.findIndex((discussion) => discussion.id === id);
  if (index === -1) return false;
  const [removed] = store.discussions.splice(index, 1);
  if (removed) {
    const replyIds = new Set(
      store.replies.filter((reply) => reply.discussionId === removed.id).map((reply) => reply.id),
    );
    store.replies = store.replies.filter((reply) => reply.discussionId !== removed.id);
    for (const key of [...store.discussionVotes]) {
      if (key.endsWith(`:${removed.id}`)) store.discussionVotes.delete(key);
    }
    for (const key of [...store.bookmarks]) {
      if (key.endsWith(`:${removed.id}`)) store.bookmarks.delete(key);
    }
    for (const key of [...store.replyVotes]) {
      const targetId = key.slice(key.indexOf(':') + 1);
      if (replyIds.has(targetId)) store.replyVotes.delete(key);
    }
  }
  return true;
}

export function listOwnDiscussions(username: string, _token?: string): OwnDiscussionSummary[] {
  return getStore()
    .discussions.filter((discussion) => discussion.authorUsername === username)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toOwnSummary);
}

export function toDiscussionDetailOwned(discussion: DiscussionRecord): DiscussionDetail & {
  id: string;
  status: DiscussionStatus;
} {
  const author = findMemberByUsername(discussion.authorUsername);
  return {
    id: discussion.id,
    slug: discussion.slug,
    title: discussion.title,
    excerpt: toExcerpt(discussion.body),
    category: {
      slug: discussion.categorySlug,
      name: categoryName(discussion.categorySlug),
    },
    tags: discussion.tagSlugs.map((slug) => ({ slug, name: tagName(slug) })),
    author: author
      ? toMemberSummary(author)
      : {
          username: discussion.authorUsername,
          displayName: discussion.authorUsername,
          role: 'member',
        },
    replyCount: visibleRepliesFor(discussion.id).length,
    viewCount: discussion.viewCount,
    voteCount: discussionVoteCount(discussion.id),
    acceptedReplyId: discussion.acceptedReplyId,
    publishedAt: discussion.publishedAt ?? discussion.createdAt,
    body: discussion.body,
    status: discussion.status as DiscussionStatus & ('published' | 'locked'),
  };
}

export function createReply(
  discussionId: string,
  authorUsername: string,
  body: string,
  _token?: string,
): ReplyRecord {
  const store = getStore();
  const reply: ReplyRecord = {
    id: crypto.randomUUID(),
    discussionId,
    authorUsername,
    body,
    status: 'visible',
    createdAt: new Date().toISOString(),
  };
  store.replies.push(reply);
  const author = findMemberByUsername(authorUsername);
  if (author) {
    addReputationEvent(author.id, 'reply_created', 'reply', reply.id);
  }
  return reply;
}

export function getReplyById(id: string, _token?: string): ReplyRecord | null {
  return getStore().replies.find((reply) => reply.id === id) ?? null;
}

export function canEditReply(reply: ReplyRecord, viewer: AuthUser): boolean {
  if (viewer.role === 'moderator' || viewer.role === 'admin') return true;
  const owner = findMemberById(viewer.id);
  return !!owner && reply.authorUsername === owner.username;
}

export function updateReply(id: string, body: string, _token?: string): ReplyRecord | null {
  const reply = getReplyById(id);
  if (!reply) return null;
  reply.body = body;
  return reply;
}

export function deleteReply(id: string, _token?: string): boolean {
  const store = getStore();
  const index = store.replies.findIndex((reply) => reply.id === id);
  if (index === -1) return false;
  store.replies.splice(index, 1);
  clearAcceptedReply(id);
  for (const key of [...store.replyVotes]) {
    if (key.endsWith(`:${id}`)) store.replyVotes.delete(key);
  }
  return true;
}

// ---------------------------------------------------------------------------
// Moderasi & laporan (M3)
// ---------------------------------------------------------------------------

function usernameById(userId: string): string {
  return findMemberById(userId)?.username ?? userId;
}

function toReport(record: ReportRecord): Report {
  const store = getStore();
  let targetSlug: string | null = null;
  if (record.targetType === 'discussion') {
    targetSlug = store.discussions.find((d) => d.id === record.targetId)?.slug ?? null;
  } else {
    const reply = store.replies.find((r) => r.id === record.targetId);
    if (reply) {
      targetSlug = store.discussions.find((d) => d.id === reply.discussionId)?.slug ?? null;
    }
  }
  return {
    id: record.id,
    reporterUsername: usernameById(record.reporterUserId),
    targetType: record.targetType,
    targetId: record.targetId,
    targetSlug,
    targetSnapshot: record.targetSnapshot,
    reasonCode: record.reasonCode,
    details: record.details,
    status: record.status,
    createdAt: record.createdAt,
    reviewedBy: record.reviewedByUserId ? usernameById(record.reviewedByUserId) : null,
    reviewedAt: record.reviewedAt,
  };
}

function toModerationAction(record: ModerationActionRecord): ModerationAction {
  return {
    id: record.id,
    moderatorUsername: usernameById(record.moderatorUserId),
    targetType: record.targetType,
    targetId: record.targetId,
    actionType: record.actionType,
    reason: record.reason,
    createdAt: record.createdAt,
  };
}

export interface ReportTargetCheck {
  ok: boolean;
  snapshot?: string;
}

/**
 * Target laporan harus ada dan terlihat oleh pelapor (publik, milik sendiri,
 * atau pelapor moderator/admin). Mengembalikan snapshot untuk arsip antrean.
 */
export function checkReportTarget(
  targetType: 'discussion' | 'reply',
  targetId: string,
  reporter: AuthUser,
): ReportTargetCheck {
  const privileged = reporter.role === 'moderator' || reporter.role === 'admin';
  if (targetType === 'discussion') {
    const discussion = getStore().discussions.find((item) => item.id === targetId) ?? null;
    if (!discussion) return { ok: false };
    if (isPublicDiscussion(discussion)) return { ok: true, snapshot: discussion.title };
    const owner = findMemberById(reporter.id);
    if (privileged || (owner && discussion.authorUsername === owner.username)) {
      return { ok: true, snapshot: discussion.title };
    }
    return { ok: false };
  }
  const reply = getReplyById(targetId);
  if (!reply) return { ok: false };
  if (reply.status === 'visible') {
    return { ok: true, snapshot: reply.body.slice(0, 120) };
  }
  return privileged ? { ok: true, snapshot: reply.body.slice(0, 120) } : { ok: false };
}

export function hasOpenReport(
  reporterUserId: string,
  targetType: 'discussion' | 'reply',
  targetId: string,
): boolean {
  return getStore().reports.some(
    (report) =>
      report.reporterUserId === reporterUserId &&
      report.targetType === targetType &&
      report.targetId === targetId &&
      (report.status === 'open' || report.status === 'reviewing'),
  );
}

export function createReport(input: {
  reporterUserId: string;
  targetType: 'discussion' | 'reply';
  targetId: string;
  targetSnapshot: string;
  reasonCode: ReportRecord['reasonCode'];
  details: string | null;
  token?: string;
}): ReportRecord {
  const store = getStore();
  const record: ReportRecord = {
    id: crypto.randomUUID(),
    reporterUserId: input.reporterUserId,
    targetType: input.targetType,
    targetId: input.targetId,
    targetSnapshot: input.targetSnapshot,
    reasonCode: input.reasonCode,
    details: input.details,
    status: 'open',
    reviewedByUserId: null,
    reviewedAt: null,
    createdAt: new Date().toISOString(),
  };
  store.reports.push(record);
  return record;
}

export interface ListReportsParams {
  limit: number;
  status?: ReportRecord['status'];
  cursor?: CursorPayload | null;
  token?: string;
}

export function listReports(params: ListReportsParams): {
  items: Report[];
  nextCursor: string | null;
} {
  let items = getStore()
    .reports.filter((report) => !params.status || report.status === params.status)
    .sort((a, b) => {
      if (a.createdAt !== b.createdAt) return a.createdAt.localeCompare(b.createdAt);
      return a.id.localeCompare(b.id);
    });

  if (params.cursor) {
    const cursor = params.cursor;
    items = items.filter(
      (report) =>
        report.createdAt > cursor.publishedAt ||
        (report.createdAt === cursor.publishedAt && report.id > cursor.id),
    );
  }

  const page = items.slice(0, params.limit);
  const hasMore = items.length > params.limit;
  const last = page.at(-1);

  return {
    items: page.map(toReport),
    nextCursor: hasMore && last ? encodeCursor({ publishedAt: last.createdAt, id: last.id }) : null,
  };
}

export function getReportById(id: string): ReportRecord | null {
  return getStore().reports.find((report) => report.id === id) ?? null;
}

export function getReportView(id: string, _token?: string): Report | null {
  const record = getReportById(id);
  return record ? toReport(record) : null;
}

export function updateReportStatus(
  id: string,
  status: ReportRecord['status'],
  reviewerUserId: string,
  _token?: string,
): ReportRecord | null {
  const report = getReportById(id);
  if (!report) return null;
  report.status = status;
  report.reviewedByUserId = reviewerUserId;
  report.reviewedAt = new Date().toISOString();
  return report;
}

export function recordAction(input: {
  moderatorUserId: string;
  targetType: ModerationActionRecord['targetType'];
  targetId: string;
  actionType: ModerationActionRecord['actionType'];
  reason: string;
  token?: string;
}): ModerationActionRecord {
  const store = getStore();
  const record: ModerationActionRecord = {
    id: crypto.randomUUID(),
    moderatorUserId: input.moderatorUserId,
    targetType: input.targetType,
    targetId: input.targetId,
    actionType: input.actionType,
    reason: input.reason,
    createdAt: new Date().toISOString(),
  };
  store.moderationActions.push(record);
  return record;
}

export function listActions(limit: number, _token?: string): ModerationAction[] {
  return getStore()
    .moderationActions.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map(toModerationAction);
}

export function moderateDiscussionStatus(
  id: string,
  status: 'published' | 'locked' | 'hidden',
  _token?: string,
): DiscussionRecord | null {
  const discussion = getDiscussionById(id);
  if (!discussion) return null;
  discussion.status = status;
  if (status === 'published' && discussion.publishedAt === null) {
    discussion.publishedAt = new Date().toISOString();
  }
  discussion.updatedAt = new Date().toISOString();
  return discussion;
}

export function moderateReplyStatus(
  id: string,
  status: 'visible' | 'hidden',
  _token?: string,
): ReplyRecord | null {
  const reply = getReplyById(id);
  if (!reply) return null;
  reply.status = status;
  if (status === 'hidden') {
    clearAcceptedReply(id);
  }
  return reply;
}

export function setMemberRole(
  userId: string,
  role: MemberRecord['role'],
  _token?: string,
): MemberRecord | null {
  const member = findMemberById(userId);
  if (!member) return null;
  member.role = role;
  return member;
}

export function findMemberByUsernameStrict(username: string): MemberRecord | null {
  return findMemberByUsername(username) ?? null;
}

// ---------------------------------------------------------------------------
// Engagement M4: vote, bookmark, accepted answer, reputasi, direktori
// ---------------------------------------------------------------------------

export function hasDiscussionVoted(userId: string, discussionId: string, _token?: string): boolean {
  return getStore().discussionVotes.has(voteKey(userId, discussionId));
}

export function hasReplyVoted(userId: string, replyId: string, _token?: string): boolean {
  return getStore().replyVotes.has(voteKey(userId, replyId));
}

export function setDiscussionVote(userId: string, discussionId: string, _token?: string): number {
  getStore().discussionVotes.add(voteKey(userId, discussionId));
  return discussionVoteCount(discussionId);
}

export function removeDiscussionVote(
  userId: string,
  discussionId: string,
  _token?: string,
): number {
  getStore().discussionVotes.delete(voteKey(userId, discussionId));
  return discussionVoteCount(discussionId);
}

export function setReplyVote(userId: string, replyId: string, _token?: string): number {
  getStore().replyVotes.add(voteKey(userId, replyId));
  return replyVoteCount(replyId);
}

export function removeReplyVote(userId: string, replyId: string, _token?: string): number {
  getStore().replyVotes.delete(voteKey(userId, replyId));
  return replyVoteCount(replyId);
}

export function hasBookmark(userId: string, discussionId: string, _token?: string): boolean {
  return getStore().bookmarks.has(voteKey(userId, discussionId));
}

export function setBookmark(userId: string, discussionId: string, _token?: string): void {
  getStore().bookmarks.add(voteKey(userId, discussionId));
}

export function removeBookmark(userId: string, discussionId: string, _token?: string): void {
  getStore().bookmarks.delete(voteKey(userId, discussionId));
}

export function listBookmarks(username: string, _token?: string): DiscussionSummary[] {
  const store = getStore();
  const member = findMemberByUsername(username);
  if (!member) return [];
  const ids = new Set(
    [...store.bookmarks]
      .filter((key) => key.startsWith(`${member.id}:`))
      .map((key) => key.slice(member.id.length + 1)),
  );
  // Hanya diskusi publik yang tampil; bookmark draft milik sendiri muncul setelah terbit.
  return publicDiscussions()
    .filter((discussion) => ids.has(discussion.id))
    .map(toSummary);
}

/** Pemilik diskusi atau moderator boleh menandai jawaban diterima. */
export function canAcceptAnswer(discussion: DiscussionRecord, viewer: AuthUser): boolean {
  if (viewer.role === 'moderator' || viewer.role === 'admin') return true;
  const owner = findMemberById(viewer.id);
  return !!owner && discussion.authorUsername === owner.username;
}

export function setAcceptedReply(
  discussionId: string,
  replyId: string | null,
  markerUserId: string,
  _token?: string,
): DiscussionRecord | null {
  const discussion = getDiscussionById(discussionId);
  if (!discussion) return null;
  if (replyId !== null) {
    const reply = getReplyById(replyId);
    if (!reply || reply.discussionId !== discussionId || reply.status !== 'visible') return null;
    discussion.acceptedReplyId = replyId;
    const replyAuthor = findMemberByUsername(reply.authorUsername);
    if (replyAuthor) {
      addReputationEvent(replyAuthor.id, 'reply_accepted', 'reply', replyId);
    }
    if (markerUserId !== replyAuthor?.id) {
      const marker = findMemberById(markerUserId);
      if (marker) {
        addReputationEvent(marker.id, 'accept_given', 'discussion', discussionId);
      }
    }
  } else {
    discussion.acceptedReplyId = null;
  }
  discussion.updatedAt = new Date().toISOString();
  return discussion;
}

/** Bersihkan penanda jawaban bila balasan disembunyikan/dihapus. */
function clearAcceptedReply(replyId: string): void {
  for (const discussion of getStore().discussions) {
    if (discussion.acceptedReplyId === replyId) {
      discussion.acceptedReplyId = null;
    }
  }
}

export function addReputationEvent(
  userId: string,
  eventType: ReputationEventRecord['eventType'],
  sourceType: ReputationEventRecord['sourceType'],
  sourceId: string,
): void {
  const store = getStore();
  const exists = store.reputationEvents.some(
    (event) =>
      event.userId === userId && event.eventType === eventType && event.sourceId === sourceId,
  );
  if (exists) return;
  const points = REPUTATION_POINTS[eventType];
  store.reputationEvents.push({
    id: crypto.randomUUID(),
    userId,
    eventType,
    pointsDelta: points,
    sourceType,
    sourceId,
    createdAt: new Date().toISOString(),
  });
}

export function listMembers(limit: number): MemberDirectoryEntry[] {
  return getStore()
    .members.map((member) => ({
      username: member.username,
      displayName: member.displayName,
      role: member.role,
      reputation: reputationTotal(member.id),
      discussionCount: getStore().discussions.filter(
        (d) => d.authorUsername === member.username && d.status !== 'draft',
      ).length,
      replyCount: getStore().replies.filter(
        (r) => r.authorUsername === member.username && r.status === 'visible',
      ).length,
      joinedAt: member.joinedAt,
    }))
    .sort((a, b) => b.reputation - a.reputation || a.username.localeCompare(b.username))
    .slice(0, limit);
}
