import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';
import { NotificationItem } from '../../types';

export const NotificationsPage: React.FC = () => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    apiRequest<{ notifications: NotificationItem[] }>('/api/notifications')
      .then((res) => setItems(res.notifications))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: number) => {
    await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
    load();
  };

  const markAllRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
    load();
  };

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading notifications...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Notifications & Announcements</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time updates for applications, approvals, documents, and evaluations.
          </p>
        </div>
        <button
          onClick={markAllRead}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
        >
          <CheckCheck className="w-4 h-4 text-blue-600" />
          Mark All Read
        </button>
      </div>

      <div className="space-y-3">
        {items.map((n) => (
          <div
            key={n.id}
            className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${
              n.is_read ? 'bg-white border-slate-200' : 'bg-blue-50/50 border-blue-200'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${n.is_read ? 'bg-slate-100 text-slate-500' : 'bg-blue-600 text-white'}`}>
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600" />}
                </div>
                <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                <p className="text-[11px] text-slate-400 mt-1.5">{formatDate(n.created_at)}</p>
              </div>
            </div>
            {!n.is_read && (
              <button
                onClick={() => markRead(n.id)}
                className="text-xs font-semibold text-blue-600 hover:underline shrink-0"
              >
                Mark read
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
