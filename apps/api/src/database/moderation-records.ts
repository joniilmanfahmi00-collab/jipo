import type { ModerationAction, ReportReason, ReportStatus } from '@jipo/contracts';

/** Record internal laporan + audit moderasi (mirip tabel `reports` & `moderation_actions`). */

export interface ReportRecord {
  id: string;
  reporterUserId: string;
  targetType: 'discussion' | 'reply';
  targetId: string;
  targetSnapshot: string;
  reasonCode: ReportReason;
  details: string | null;
  status: ReportStatus;
  reviewedByUserId: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface ModerationActionRecord {
  id: string;
  moderatorUserId: string;
  targetType: 'discussion' | 'reply' | 'profile' | 'report';
  targetId: string;
  actionType: ModerationAction['actionType'];
  reason: string;
  createdAt: string;
}

/** Event reputasi (mirip tabel `reputation_events`). Poin hanya dari event tervalidasi. */
export interface ReputationEventRecord {
  id: string;
  userId: string;
  eventType: 'discussion_published' | 'reply_created' | 'reply_accepted' | 'accept_given';
  pointsDelta: number;
  sourceType: 'discussion' | 'reply';
  sourceId: string;
  createdAt: string;
}
