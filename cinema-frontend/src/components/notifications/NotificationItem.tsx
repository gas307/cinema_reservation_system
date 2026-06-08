import type { NotificationSummary } from '../../types/notification.types';
import { formatDateTime } from '../../utils/formatters';

interface NotificationItemProps {
  notification: NotificationSummary;
  onClick: (id: string) => void;
}

export default function NotificationItem({ notification, onClick }: NotificationItemProps) {
  const isUnread = notification.status === 'UNREAD';

  return (
    <div
      onClick={() => {
        if (isUnread) onClick(notification.notificationId);
      }}
      className={`p-4 rounded-lg border transition-colors ${
        isUnread
          ? 'border-l-4 border-l-indigo-500 border-gray-200 bg-indigo-50/30 cursor-pointer hover:bg-indigo-50'
          : 'border-gray-100 bg-white'
      }`}
      role={isUnread ? 'button' : undefined}
      tabIndex={isUnread ? 0 : undefined}
      onKeyDown={(e) => {
        if (isUnread && (e.key === 'Enter' || e.key === ' ')) {
          onClick(notification.notificationId);
        }
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-block px-2 py-0.5 text-xs font-medium rounded bg-gray-100 text-gray-600">
              {notification.type}
            </span>
            {isUnread && (
              <span className="inline-block w-2 h-2 rounded-full bg-indigo-500" />
            )}
          </div>
          <p className={`text-sm ${isUnread ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
            {notification.subject}
          </p>
        </div>
        <span className="text-xs text-gray-400 whitespace-nowrap">
          {formatDateTime(notification.createdAt)}
        </span>
      </div>
    </div>
  );
}
