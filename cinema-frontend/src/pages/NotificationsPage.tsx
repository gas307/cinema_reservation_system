import { useEffect, useState } from 'react';
import { getNotifications, markAsRead } from '../api/notifications.api';
import { extractErrorMessage } from '../api/client';
import { useNotificationStore } from '../stores/notification.store';
import type { NotificationSummary } from '../types/notification.types';
import NotificationItem from '../components/notifications/NotificationItem';
import LoadingSkeleton from '../components/shared/LoadingSkeleton';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { setUnreadCount, decrementUnread } = useNotificationStore();

  useEffect(() => {
    const fetchNotifications = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getNotifications();
        setNotifications(data);
        const unread = data.filter((n) => n.status === 'UNREAD').length;
        setUnreadCount(unread);
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchNotifications();
  }, [setUnreadCount]);

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await markAsRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) =>
          n.notificationId === notificationId ? { ...n, status: 'READ' as const } : n
        )
      );
      decrementUnread();
    } catch {
      // Silently fail — notification stays unread visually
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Notifications</h1>

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <LoadingSkeleton key={i} />
          ))}
        </div>
      )}

      {error && !loading && (
        <p className="text-red-600 text-center py-8">{error}</p>
      )}

      {!loading && !error && notifications.length === 0 && (
        <p className="text-gray-500 text-center py-12">No notifications.</p>
      )}

      {!loading && !error && notifications.length > 0 && (
        <div className="space-y-2">
          {notifications.map((n) => (
            <NotificationItem
              key={n.notificationId}
              notification={n}
              onClick={handleMarkAsRead}
            />
          ))}
        </div>
      )}
    </div>
  );
}
