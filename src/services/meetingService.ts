import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Meeting, MeetingActionItem } from '../types';

export const meetingService = {
  async fetchMeetings(): Promise<Meeting[]> {
    if (!isSupabaseConfigured()) {
      return [];
    }
    try {
      const { data, error } = await supabase
        .from('meetings')
        .select(`
          *,
          meeting_participants (*),
          meeting_decisions (*),
          meeting_action_items (*)
        `)
        .order('date', { ascending: false });

      if (error || !data || data.length === 0) {
        return [];
      }

      return data.map((m: any) => ({
        id: m.id,
        title: m.title,
        projectId: m.project_id,
        date: m.date,
        startTime: m.start_time,
        endTime: m.end_time,
        location: m.location,
        meetLink: m.meet_link || m.external_join_url,
        organizerId: m.organizer_id,
        participantIds: (m.meeting_participants || []).map((p: any) => p.user_id).filter(Boolean),
        participantsDetail: (m.meeting_participants || []).map((p: any) => ({
          userId: p.user_id,
          email: p.email || '',
          displayName: p.display_name || '',
          responseStatus: p.response_status || 'NONE',
          isExternal: p.is_external || false,
        })),
        agenda: m.agenda || '',
        discussionNotes: m.discussion_notes || '',
        decisions: (m.meeting_decisions || []).map((d: any) => d.decision_text),
        actionItems: (m.meeting_action_items || []).map((ai: any) => ({
          id: ai.id,
          title: ai.title,
          assigneeId: ai.assignee_id,
          dueDate: ai.due_date,
          priority: ai.priority,
          isConverted: ai.is_converted,
          convertedToTaskId: ai.converted_to_task_id,
          notes: ai.notes,
        })),
        status: m.status,
        source: m.source || 'INTERNAL',
        meetingType: m.meeting_type || (m.source === 'MICROSOFT_TEAMS' ? 'TEAMS' : 'INTERNAL'),
        externalProvider: m.external_provider,
        externalMeetingId: m.external_meeting_id,
        externalEventId: m.external_event_id,
        externalJoinUrl: m.external_join_url,
        syncStatus: m.sync_status || 'INTERNAL_ONLY',
        lastSyncedAt: m.last_synced_at,
        syncError: m.sync_error,
        timezone: m.timezone || 'Asia/Jakarta',
        createdAt: m.created_at,
        updatedAt: m.updated_at,
      }));
    } catch {
      return [];
    }
  },

  async createMeeting(meeting: Partial<Meeting>): Promise<Meeting> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('meetings')
          .insert({
            title: meeting.title,
            project_id: meeting.projectId,
            date: meeting.date,
            start_time: meeting.startTime,
            end_time: meeting.endTime,
            location: meeting.location,
            meet_link: meeting.meetLink || meeting.externalJoinUrl,
            organizer_id: meeting.organizerId,
            agenda: meeting.agenda,
            discussion_notes: meeting.discussionNotes,
            status: meeting.status || 'SCHEDULED',
            source: meeting.source || 'INTERNAL',
            external_provider: meeting.externalProvider,
            external_meeting_id: meeting.externalMeetingId,
            external_event_id: meeting.externalEventId,
            external_join_url: meeting.externalJoinUrl,
            sync_status: meeting.syncStatus || (meeting.source === 'MICROSOFT_TEAMS' ? 'SYNCED' : 'INTERNAL_ONLY'),
            last_synced_at: meeting.lastSyncedAt,
            timezone: meeting.timezone || 'Asia/Jakarta',
          })
          .select()
          .single();

        if (!error && data) {
          if (meeting.participantIds && meeting.participantIds.length > 0) {
            await supabase.from('meeting_participants').insert(
              meeting.participantIds.map(uid => ({
                meeting_id: data.id,
                user_id: uid,
              }))
            );
          }
          if (meeting.decisions && meeting.decisions.length > 0) {
            await supabase.from('meeting_decisions').insert(
              meeting.decisions.map(d => ({
                meeting_id: data.id,
                decision_text: d,
              }))
            );
          }
          if (meeting.actionItems && meeting.actionItems.length > 0) {
            await supabase.from('meeting_action_items').insert(
              meeting.actionItems.map(ai => ({
                meeting_id: data.id,
                title: ai.title,
                assignee_id: ai.assigneeId,
                due_date: ai.dueDate,
                priority: ai.priority,
                is_converted: false,
                notes: ai.notes,
              }))
            );
          }
        }
      } catch (e) {
        console.error('Error creating meeting in Supabase:', e);
      }
    }

    return {
      id: meeting.id || `meet-${Date.now()}`,
      title: meeting.title || 'Untitled Meeting',
      projectId: meeting.projectId || '',
      date: meeting.date || new Date().toISOString().split('T')[0],
      startTime: meeting.startTime || '09:00',
      endTime: meeting.endTime || '10:00',
      location: meeting.location || 'Online',
      meetLink: meeting.meetLink,
      organizerId: meeting.organizerId || '',
      participantIds: meeting.participantIds || [],
      agenda: meeting.agenda || '',
      discussionNotes: meeting.discussionNotes || '',
      decisions: meeting.decisions || [],
      actionItems: meeting.actionItems || [],
      status: meeting.status || 'SCHEDULED',
      source: meeting.source || 'INTERNAL',
      meetingType: meeting.meetingType || 'INTERNAL',
      externalProvider: meeting.externalProvider,
      externalMeetingId: meeting.externalMeetingId,
      externalEventId: meeting.externalEventId,
      externalJoinUrl: meeting.externalJoinUrl,
      syncStatus: meeting.syncStatus || 'INTERNAL_ONLY',
      lastSyncedAt: meeting.lastSyncedAt,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  async updateMeeting(meetingId: string, updates: Partial<Meeting>): Promise<void> {
    if (!isSupabaseConfigured()) return;
    try {
      await supabase
        .from('meetings')
        .update({
          title: updates.title,
          date: updates.date,
          start_time: updates.startTime,
          end_time: updates.endTime,
          location: updates.location,
          meet_link: updates.meetLink,
          agenda: updates.agenda,
          discussion_notes: updates.discussionNotes,
          status: updates.status,
          source: updates.source,
          sync_status: updates.syncStatus,
          last_synced_at: updates.lastSyncedAt,
          updated_at: new Date().toISOString(),
        })
        .eq('id', meetingId);
    } catch (e) {
      console.error('Error updating meeting in Supabase:', e);
    }
  },

  async markActionItemConverted(actionItemId: string, taskId: string): Promise<void> {
    if (!isSupabaseConfigured()) return;
    try {
      await supabase
        .from('meeting_action_items')
        .update({
          is_converted: true,
          converted_to_task_id: taskId,
        })
        .eq('id', actionItemId);
    } catch (e) {
      console.error('Error converting action item in Supabase:', e);
    }
  },
};
