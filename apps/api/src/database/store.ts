import {
  categories as seedCategories,
  discussions as seedDiscussions,
  members as seedMembers,
  replies as seedReplies,
  tags as seedTags,
} from './seed';
import type {
  CategoryRecord,
  DiscussionRecord,
  MemberRecord,
  ReplyRecord,
  TagRecord,
} from './records';
import type {
  ModerationActionRecord,
  ReportRecord,
  ReputationEventRecord,
} from './moderation-records';
import { hashPassword } from '../lib/password';

/**
 * Store in-memory untuk auth lokal + tulis (M2-M4, dev/test).
 *
 * Menggantikan akses langsung ke `seed.ts` agar repository mendukung create /
 * update / delete tanpa database. Saat Supabase tersedia, seluruh file ini
 * diganti implementasi SQL; kontrak API tidak berubah.
 *
 * Kredensial demo: semua anggota seed memakai password `password123`.
 */

export interface Credentials {
  userId: string;
  email: string;
  passwordHash: string;
}

export interface MutableStore {
  members: MemberRecord[];
  categories: CategoryRecord[];
  tags: TagRecord[];
  discussions: DiscussionRecord[];
  replies: ReplyRecord[];
  reports: ReportRecord[];
  moderationActions: ModerationActionRecord[];
  discussionVotes: Set<string>;
  replyVotes: Set<string>;
  bookmarks: Set<string>;
  reputationEvents: ReputationEventRecord[];
  credentials: Map<string, Credentials>;
  emailToUserId: Map<string, string>;
}

const DEMO_PASSWORD = 'password123';

/** Aturan poin reputasi M4 (lihat ADR-014). */
export const REPUTATION_POINTS = {
  discussion_published: 5,
  reply_created: 3,
  reply_accepted: 15,
  accept_given: 2,
} as const;

let store: MutableStore | null = null;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function voteKey(userId: string, targetId: string): string {
  return `${userId}:${targetId}`;
}

export function resetStore(): MutableStore {
  const members = clone(seedMembers);
  const fresh: MutableStore = {
    members,
    categories: clone(seedCategories),
    tags: clone(seedTags),
    discussions: clone(seedDiscussions),
    replies: clone(seedReplies),
    reports: [],
    moderationActions: [],
    discussionVotes: new Set(),
    replyVotes: new Set(),
    bookmarks: new Set(),
    reputationEvents: [],
    credentials: new Map(),
    emailToUserId: new Map(),
  };
  for (const member of members) {
    fresh.credentials.set(member.id, {
      userId: member.id,
      email: member.email.toLowerCase(),
      passwordHash: hashPassword(DEMO_PASSWORD),
    });
    fresh.emailToUserId.set(member.email.toLowerCase(), member.id);
  }
  seedBaselineReputation(fresh);
  store = fresh;
  return fresh;
}

/**
 * Event reputasi baseline untuk konten seed — seolah aksi seed terjadi
 * lewat API (diskusi terbit +5, balasan visible +3). Deterministik.
 */
function seedBaselineReputation(store: MutableStore): void {
  for (const discussion of store.discussions) {
    if (discussion.publishedAt === null) continue;
    const author = store.members.find((m) => m.username === discussion.authorUsername);
    if (!author) continue;
    store.reputationEvents.push({
      id: `seed-rep-${discussion.id}`,
      userId: author.id,
      eventType: 'discussion_published',
      pointsDelta: REPUTATION_POINTS.discussion_published,
      sourceType: 'discussion',
      sourceId: discussion.id,
      createdAt: discussion.publishedAt,
    });
  }
  for (const reply of store.replies) {
    if (reply.status !== 'visible') continue;
    const author = store.members.find((m) => m.username === reply.authorUsername);
    if (!author) continue;
    store.reputationEvents.push({
      id: `seed-rep-${reply.id}`,
      userId: author.id,
      eventType: 'reply_created',
      pointsDelta: REPUTATION_POINTS.reply_created,
      sourceType: 'reply',
      sourceId: reply.id,
      createdAt: reply.createdAt,
    });
  }
}

export function getStore(): MutableStore {
  if (!store) return resetStore();
  return store;
}

export { voteKey };
