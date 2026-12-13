import type { DiscussionStatus, MemberRole } from '@jipo/contracts';

/**
 * Bentuk record internal (mirip baris database).
 * Tipe ini TIDAK diekspor ke client. Field seperti `email` hanya boleh
 * dipakai di server dan tidak pernah masuk respons publik.
 */

export interface MemberRecord {
  id: string;
  username: string;
  displayName: string;
  email: string;
  bio: string | null;
  websiteUrl: string | null;
  githubUrl: string | null;
  avatarPath: string | null;
  role: MemberRole;
  joinedAt: string;
}

export interface CategoryRecord {
  slug: string;
  name: string;
  description: string;
  position: number;
  isActive: boolean;
}

export interface TagRecord {
  slug: string;
  name: string;
  description: string | null;
}

export interface DiscussionRecord {
  id: string;
  slug: string;
  title: string;
  body: string;
  categorySlug: string;
  tagSlugs: string[];
  authorUsername: string;
  status: DiscussionStatus;
  viewCount: number;
  acceptedReplyId: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReplyRecord {
  id: string;
  discussionId: string;
  authorUsername: string;
  body: string;
  status: 'visible' | 'hidden';
  createdAt: string;
}
