/**
 * Kontrak API bersama antara `apps/api` (Hono) dan `apps/web` (SvelteKit).
 *
 * Semua tipe di sini menggambarkan bentuk JSON publik `/v1`.
 * Jangan menambahkan field privat (email, token, data moderasi) ke tipe
 * yang dipakai endpoint publik.
 */

// ---------------------------------------------------------------------------
// Envelope respons (lihat docs/API_SPEC.md)
// ---------------------------------------------------------------------------

export interface ApiMeta {
  nextCursor?: string | null;
  total?: number;
}

export interface ApiSuccess<T, M extends ApiMeta = ApiMeta> {
  data: T;
  meta?: M;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown[];
  };
}

// ---------------------------------------------------------------------------
// Entitas publik
// ---------------------------------------------------------------------------

export type MemberRole = 'member' | 'moderator' | 'admin';

export interface MemberSummary {
  username: string;
  displayName: string;
  role: MemberRole;
  avatarUrl?: string | null;
}

export interface MemberProfile extends MemberSummary {
  bio: string | null;
  websiteUrl: string | null;
  githubUrl: string | null;
  joinedAt: string;
  reputation: number;
  badges: string[];
  avatarUrl: string | null;
}

export interface MemberDirectoryEntry extends MemberSummary {
  reputation: number;
  discussionCount: number;
  replyCount: number;
  joinedAt: string;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  position: number;
  discussionCount: number;
}

export interface Tag {
  slug: string;
  name: string;
  description: string | null;
  discussionCount: number;
}

export type DiscussionStatus = 'draft' | 'published' | 'locked' | 'hidden';

export interface DiscussionSummary {
  slug: string;
  title: string;
  excerpt: string;
  category: Pick<Category, 'slug' | 'name'>;
  tags: Array<Pick<Tag, 'slug' | 'name'>>;
  author: MemberSummary;
  replyCount: number;
  viewCount: number;
  voteCount: number;
  acceptedReplyId: string | null;
  publishedAt: string;
}

export interface DiscussionDetail extends DiscussionSummary {
  id: string;
  body: string;
  status: Extract<DiscussionStatus, 'published' | 'locked'>;
}

export interface Reply {
  id: string;
  author: MemberSummary;
  body: string;
  voteCount: number;
  createdAt: string;
}

export interface VoteState {
  targetType: 'discussion' | 'reply';
  targetId: string;
  voted: boolean;
  voteCount: number;
}

export interface VoteLookupInput {
  items: Array<{ targetType: 'discussion' | 'reply'; targetId: string }>;
}

export type SearchResult = DiscussionSummary;

// ---------------------------------------------------------------------------
// Auth & write DTO (M2)
// ---------------------------------------------------------------------------

/** User yang terautentikasi (dari Bearer token). Tidak ada email. */
export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  role: MemberRole;
  avatarUrl?: string | null;
}

/** Profil sendiri: profil publik + email. */
export interface SelfProfile extends MemberProfile {
  id: string;
  email: string;
}

export interface AuthSession {
  user: AuthUser;
  token: string;
  expiresAt: string;
}

export interface SignupInput {
  email: string;
  username: string;
  displayName: string;
  password: string;
  turnstileToken?: string;
}

export interface LoginInput {
  /** Email atau username. */
  identifier: string;
  password: string;
}

export type NewDiscussionStatus = 'draft' | 'published';

export interface CreateDiscussionInput {
  title: string;
  category: string;
  tags: string[];
  body: string;
  status?: NewDiscussionStatus;
  turnstileToken?: string;
}

export interface UpdateDiscussionInput {
  title?: string;
  category?: string;
  tags?: string[];
  body?: string;
  status?: NewDiscussionStatus;
}

export interface CreateReplyInput {
  body: string;
  turnstileToken?: string;
}

export interface UpdateReplyInput {
  body: string;
}

export interface UpdateProfileInput {
  displayName?: string;
  bio?: string | null;
  websiteUrl?: string | null;
  githubUrl?: string | null;
}

/** Ringkasan diskusi milik sendiri (semua status, untuk dashboard/edit). */
export interface OwnDiscussionSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: Pick<Category, 'slug' | 'name'>;
  tags: Array<Pick<Tag, 'slug' | 'name'>>;
  status: DiscussionStatus;
  replyCount: number;
  viewCount: number;
  voteCount: number;
  acceptedReplyId: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Moderasi & laporan (M3)
// ---------------------------------------------------------------------------

export type ReportReason =
  'spam' | 'harassment' | 'personal_info' | 'harmful' | 'copyright' | 'misleading' | 'other';

export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'rejected';

export type ReportTargetType = 'discussion' | 'reply';

export interface CreateReportInput {
  targetType: ReportTargetType;
  targetId: string;
  reasonCode: ReportReason;
  details?: string;
  turnstileToken?: string;
}

export interface Report {
  id: string;
  reporterUsername: string;
  targetType: ReportTargetType;
  targetId: string;
  /** Slug diskusi target (atau diskusi induk balasan) untuk navigasi moderator. */
  targetSlug: string | null;
  /** Judul/ringkasan target saat dilaporkan (snapshot, tetap ada walau konten dihapus). */
  targetSnapshot: string;
  reasonCode: ReportReason;
  details: string | null;
  status: ReportStatus;
  createdAt: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
}

export type ModerationActionType =
  | 'lock'
  | 'unlock'
  | 'hide'
  | 'restore'
  | 'hide_reply'
  | 'restore_reply'
  | 'report_status'
  | 'role_change'
  | 'note';

export interface ModerationAction {
  id: string;
  moderatorUsername: string;
  targetType: ReportTargetType | 'profile' | 'report';
  targetId: string;
  actionType: ModerationActionType;
  reason: string;
  createdAt: string;
}

export interface ModerateDiscussionInput {
  status: 'published' | 'locked' | 'hidden';
  reason: string;
}

export interface ModerateReplyInput {
  status: 'visible' | 'hidden';
  reason: string;
}

// ---------------------------------------------------------------------------
// Batas validasi (mirror Zod di API)
// ---------------------------------------------------------------------------

export const TITLE_MIN_LENGTH = 12;
export const TITLE_MAX_LENGTH = 180;
export const DISCUSSION_BODY_MIN_LENGTH = 20;
export const DISCUSSION_BODY_MAX_LENGTH = 60000;
export const REPLY_BODY_MIN_LENGTH = 2;
export const REPLY_BODY_MAX_LENGTH = 30000;
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
export const DISPLAY_NAME_MIN_LENGTH = 1;
export const DISPLAY_NAME_MAX_LENGTH = 60;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const BIO_MAX_LENGTH = 500;
export const MAX_TAGS_PER_DISCUSSION = 5;

// ---------------------------------------------------------------------------
// Query params
// ---------------------------------------------------------------------------

export interface DiscussionListQuery {
  limit?: number;
  cursor?: string;
  category?: string;
  tag?: string;
}

export interface SearchQuery {
  q: string;
  category?: string;
  tag?: string;
  limit?: number;
}

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;
export const MAX_SEARCH_LENGTH = 100;
export const MIN_SEARCH_LENGTH = 2;
