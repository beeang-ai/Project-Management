import React, { useState } from 'react';
import { 
  Bell, X, Check, ShieldAlert, AlertOctagon, Clock, 
  Calendar, CheckCircle2, AlertTriangle, Layers
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppNotification, NotificationCategory } from '../../types';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTask?: (taskId: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  onSelectTask
}) => {
  const { notifications, markNotificationAsRead, markAllNotificationsAsRead, tasks } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  if (!isOpen) return null;

  const categories = ['ALL', 'ESCALATION', 'OVERDUE', 'DEADLINE', 'TASK', 'MEETING', 'SYSTEM'];

  const filteredNotifs = notifications.filter(n => {
    if (selectedCategory !== 'ALL' && n.category !== selectedCategory) return false;
    return true;
  });

  const getCategoryIcon = (category: NotificationCategory, level: AppNotification['level']) => {
    switch (category) {
      case 'ESCALATION':
        return <ShieldAlert className="w-4 h-4 text-rose-500 animate-pulse" />;
      case 'OVERDUE':
        return <AlertOctagon className="w-4 h-4 text-rose-400" />;
      case 'DEADLINE':
        return <Clock className="w-4 h-4 text-amber-400" />;
      case 'MEETING':
        return <Calendar className="w-4 h-4 text-sky-400" />;
      case 'TASK':
        return <Layers className="w-4 h-4 text-purple-400" />;
      default:
        return <Bell className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-sm animate-fade-in flex justify-end">
      <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full p-5 flex flex-col justify-between shadow-2xl animate-slide-up">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Notification & Alert Center</h2>
                <p className="text-[11px] text-slate-400">Peringatan deadline dan eskalasi aktif.</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-colors ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Notifications List */}
          <div className="space-y-2.5 max-h-[calc(100vh-210px)] overflow-y-auto pr-1">
            {filteredNotifs.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-60" />
                <p>Tidak ada notifikasi dalam kategori ini.</p>
              </div>
            ) : (
              filteredNotifs.map(notif => (
                <div
                  key={notif.id}
                  onClick={() => {
                    markNotificationAsRead(notif.id);
                    if (notif.relatedTaskId && onSelectTask) {
                      onSelectTask(notif.relatedTaskId);
                      onClose();
                    }
                  }}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                    !notif.isRead
                      ? notif.level === 'CRITICAL' || notif.category === 'ESCALATION'
                        ? 'bg-rose-950/20 border-rose-500/40'
                        : 'bg-slate-850 border-amber-500/30'
                      : 'bg-slate-900/60 border-slate-800 opacity-60 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {getCategoryIcon(notif.category, notif.level)}
                      <span className="text-xs font-bold text-white">{notif.title}</span>
                    </div>
                    {!notif.isRead && (
                      <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                    )}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{notif.message}</p>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1">
                    <span>{notif.category}</span>
                    <span>{new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={markAllNotificationsAsRead}
            className="text-xs text-amber-400 font-bold hover:underline"
          >
            Mark All as Read
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
