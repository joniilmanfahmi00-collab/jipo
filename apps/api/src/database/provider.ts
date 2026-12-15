import * as local from './repository';
import * as remote from './supabase-repository';
import { useSupabase } from '../lib/supabase';

/**
 * Dispatcher lapisan data (M2-penuh: migrasi Supabase).
 *
 * - `AUTH_PROVIDER=supabase` (plus SUPABASE_URL + SUPABASE_ANON_KEY):
 *   semua query lewat PostgREST dengan JWT milik user; RLS menegakkan akses.
 * - Selain itu: store in-memory lokal (dev & test deterministik).
 *
 * Tanda tangan mengikuti implementasi lokal (sinkron); di mode supabase
 * nilai aktualnya Promise — pemanggil WAJIB `await` semua fungsi ini.
 */

type Local = typeof local;
type SharedName = keyof Local & keyof typeof remote;

const localImpl = local as unknown as Record<string, (...args: never[]) => unknown>;
const remoteImpl = remote as unknown as Record<string, (...args: never[]) => unknown>;

function pick<K extends SharedName>(name: K): Local[K] {
  const fn = (...args: never[]): unknown => {
    const impl = useSupabase() ? remoteImpl : localImpl;
    const target = impl[name as string];
    if (typeof target !== 'function') {
      throw new Error(`Fungsi ${name} tidak tersedia pada provider aktif`);
    }
    const result = target(...args);
    return result instanceof Promise ? result : Promise.resolve(result);
  };
  return fn as unknown as Local[K];
}

export const listDiscussions = pick('listDiscussions');
export const getDiscussionBySlug = pick('getDiscussionBySlug');
export const listRepliesForSlug = pick('listRepliesForSlug');
export const listCategories = pick('listCategories');
export const listTags = pick('listTags');
export const getMemberProfile = pick('getMemberProfile');
export const searchDiscussions = pick('searchDiscussions');
export const listMembers = pick('listMembers');
export const findMemberByEmailOrUsername = pick('findMemberByEmailOrUsername');
export const isUsernameTaken = pick('isUsernameTaken');
export const createDiscussion = pick('createDiscussion');
export const updateMemberProfile = pick('updateMemberProfile');
export const getSelfProfile = pick('getSelfProfile');
export const updateDiscussion = pick('updateDiscussion');
export const deleteDiscussion = pick('deleteDiscussion');
export const listOwnDiscussions = pick('listOwnDiscussions');
export const getDiscussionById = pick('getDiscussionById');
export const getVisibleDiscussion = pick('getVisibleDiscussion');
export const canEditDiscussion = pick('canEditDiscussion');
export const canEditReply = pick('canEditReply');
export const createReply = pick('createReply');
export const getReplyById = pick('getReplyById');
export const updateReply = pick('updateReply');
export const deleteReply = pick('deleteReply');
export const checkReportTarget = pick('checkReportTarget');
export const hasOpenReport = pick('hasOpenReport');
export const createReport = pick('createReport');
export const listReports = pick('listReports');
export const getReportView = pick('getReportView');
export const updateReportStatus = pick('updateReportStatus');
export const recordAction = pick('recordAction');
export const listActions = pick('listActions');
export const moderateDiscussionStatus = pick('moderateDiscussionStatus');
export const moderateReplyStatus = pick('moderateReplyStatus');
export const setMemberRole = pick('setMemberRole');
export const findMemberByUsernameStrict = pick('findMemberByUsernameStrict');
export const categoryExists = pick('categoryExists');
export const ensureTags = pick('ensureTags');
export const discussionVoteCount = pick('discussionVoteCount');
export const replyVoteCount = pick('replyVoteCount');
export const hasDiscussionVoted = pick('hasDiscussionVoted');
export const hasReplyVoted = pick('hasReplyVoted');
export const setDiscussionVote = pick('setDiscussionVote');
export const removeDiscussionVote = pick('removeDiscussionVote');
export const setReplyVote = pick('setReplyVote');
export const removeReplyVote = pick('removeReplyVote');
export const hasBookmark = pick('hasBookmark');
export const setBookmark = pick('setBookmark');
export const removeBookmark = pick('removeBookmark');
export const listBookmarks = pick('listBookmarks');
export const setAvatarPath = pick('setAvatarPath');
export const canAcceptAnswer = pick('canAcceptAnswer');
export const setAcceptedReply = pick('setAcceptedReply');
export const reputationTotal = pick('reputationTotal');
export const memberBadges = pick('memberBadges');
