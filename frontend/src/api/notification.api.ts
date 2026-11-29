import { apiClient } from './apiClient';

export interface Notification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'promotion';
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationPage {
  notifications: Notification[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface NotificationQuery {
  page?: number;
  limit?: number;
}

const BASE = '/notifications';

export const notificationApi = {
  getAll: (params: NotificationQuery = {}): Promise<NotificationPage> => {
    const search = new URLSearchParams();
    if (params.page !== undefined) search.set('page', String(params.page));
    if (params.limit !== undefined) search.set('limit', String(params.limit));

    const query = search.toString();
    return apiClient<NotificationPage>(`${BASE}${query ? `?${query}` : ''}`, {
      method: 'GET',
    });
  },

  create: (data: {
    title: string;
    message: string;
    type?: Notification['type'];
  }): Promise<Notification> =>
    apiClient<Notification>(BASE, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  markAsRead: (id: string): Promise<Notification> =>
    apiClient<Notification>(`${BASE}/${id}/read`, { method: 'PUT' }),

  markAllAsRead: (): Promise<{ message: string }> =>
    apiClient<{ message: string }>(`${BASE}/read-all`, { method: 'PUT' }),

  remove: (id: string): Promise<{ message: string }> =>
    apiClient<{ message: string }>(`${BASE}/${id}`, { method: 'DELETE' }),
};
