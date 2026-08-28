import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { AppNotification } from '../types';

export const notificationService = {
  async fetchNotifications(userId: string): Promise<AppNotification[]> {
    if (!isSupabaseConfigured()) {
      return [];
    }
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) {
        return [];
      }

      return data.map((n: any) => ({
        id: n.id,
        userId: n.user_id,
        title: n.title,
        message: n.message,
        category: n.category,
        level: n.level,
        isRead: n.is_read,
        escalationDay: n.escalation_day,
        relatedTaskId: n.related_task_id,
        relatedProjectId: n.related_project_id,
        relatedMeetingId: n.related_meeting_id,
        createdAt: n.created_at,
      }));
    } catch {
      return [];
    }
  },

  async markAsRead(notificationId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('id', notificationId);
      } catch (e) {
        console.error('Error marking notification read in Supabase:', e);
      }
    }
  },

  async markAllAsRead(userId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('user_id', userId);
      } catch (e) {
        console.error('Error marking all notifications read in Supabase:', e);
      }
    }
  },

  async fetchPreferences(userId: string): Promise<any> {
    if (!isSupabaseConfigured()) {
      return null;
    }
    try {
      const { data } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();
      return data;
    } catch {
      return null;
    }
  },

  async updatePreferences(userId: string, prefs: any): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('notification_preferences')
          .upsert({
            user_id: userId,
            ...prefs,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id' });
      } catch (e) {
        console.error('Error updating notification preferences:', e);
      }
    }
  }
};
