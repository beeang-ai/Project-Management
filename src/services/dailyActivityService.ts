import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DailyCheckIn, DailyCheckOut, IncompleteReasonItem } from '../types';

export const dailyActivityService = {
  async fetchCheckIns(userId: string): Promise<DailyCheckIn[]> {
    if (!isSupabaseConfigured()) {
      return [];
    }
    try {
      const { data, error } = await supabase
        .from('daily_checkins')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

      if (error || !data || data.length === 0) {
        return [];
      }

      return data.map((d: any) => ({
        id: d.id,
        userId: d.user_id,
        date: d.date,
        checkInTime: d.check_in_time,
        plannedHours: Number(d.planned_hours) || 7.5,
        focusNote: d.focus_note,
        selectedTaskIds: Array.isArray(d.selected_task_ids) ? d.selected_task_ids : [],
      }));
    } catch {
      return [];
    }
  },

  async submitCheckIn(checkIn: Partial<DailyCheckIn>): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('daily_checkins')
          .upsert({
            user_id: checkIn.userId,
            date: checkIn.date || new Date().toISOString().split('T')[0],
            check_in_time: checkIn.checkInTime || '08:00',
            planned_hours: checkIn.plannedHours || 7.5,
            focus_note: checkIn.focusNote,
            selected_task_ids: checkIn.selectedTaskIds || [],
          }, { onConflict: 'user_id,date' });
      } catch (e) {
        console.error('Error submitting daily checkin to Supabase:', e);
      }
    }
  },

  async fetchCheckOuts(userId: string): Promise<DailyCheckOut[]> {
    if (!isSupabaseConfigured()) {
      return [];
    }
    try {
      const { data, error } = await supabase
        .from('daily_checkouts')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

      if (error || !data || data.length === 0) {
        return [];
      }

      return data.map((d: any) => ({
        id: d.id,
        userId: d.user_id,
        date: d.date,
        checkOutTime: d.check_out_time,
        completedTaskCount: Number(d.completed_task_count) || 0,
        inProgressCount: Number(d.in_progress_count) || 0,
        overdueCount: Number(d.overdue_count) || 0,
        incompleteReasons: Array.isArray(d.incomplete_reasons) ? d.incomplete_reasons : [],
        reflectionNotes: d.reflection_notes || '',
      }));
    } catch {
      return [];
    }
  },

  async submitCheckOut(checkOut: Partial<DailyCheckOut>): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('daily_checkouts')
          .upsert({
            user_id: checkOut.userId,
            date: checkOut.date || new Date().toISOString().split('T')[0],
            check_out_time: checkOut.checkOutTime || '17:00',
            completed_task_count: checkOut.completedTaskCount || 0,
            in_progress_count: checkOut.inProgressCount || 0,
            overdue_count: checkOut.overdueCount || 0,
            incomplete_reasons: checkOut.incompleteReasons || [],
            reflection_notes: checkOut.reflectionNotes || '',
          }, { onConflict: 'user_id,date' });
      } catch (e) {
        console.error('Error submitting daily checkout to Supabase:', e);
      }
    }
  }
};
