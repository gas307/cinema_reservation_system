// ─── Notification Context DTOs ───────────────────────────────────────────────

export interface NotificationSummary {
  notificationId: string;
  type: string;
  subject: string;
  status: 'UNREAD' | 'READ';
  createdAt: string;
}
