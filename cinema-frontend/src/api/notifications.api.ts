import apiClient from './client';
import type { NotificationSummary } from '../types/notification.types';

export async function getNotifications(): Promise<NotificationSummary[]> {
  const response = await apiClient.get<NotificationSummary[]>('/notifications');
  return response.data;
}

export async function markAsRead(id: string): Promise<void> {
  await apiClient.put(`/notifications/${id}/read`);
}
