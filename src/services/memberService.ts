import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { User, UserRole, UserStatus } from '../types';
import { DEFAULT_AVATAR } from './authService';

export interface MemberRecord extends User {
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserDetailMetrics {
  user: User;
  assignedProjectCount: number;
  assignedTaskCount: number;
  completedTaskCount: number;
  organizedMeetingCount: number;
  participatedMeetingCount: number;
  submittedCRCount: number;
  ownedDeliverableCount: number;
  ownedDocCount: number;
}

export const memberService = {
  /**
   * Fetch all members / master users from Supabase profiles
   */
  async fetchMembers(): Promise<MemberRecord[]> {
    if (!isSupabaseConfigured()) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) {
        return [];
      }

      return data.map((d: any) => ({
        id: d.id,
        name: d.full_name,
        displayName: d.display_name || d.full_name,
        email: d.email,
        employeeCode: d.employee_code || '',
        avatar: d.avatar_url || DEFAULT_AVATAR,
        role: (d.role || 'member') as UserRole,
        status: (d.status || 'ACTIVE') as UserStatus,
        department: d.department || 'Digital Transformation',
        jobTitle: d.job_title || 'Team Member',
        position: d.position || d.job_title || 'Specialist',
        timezone: d.timezone || 'Asia/Jakarta',
        notificationEnabled: d.notification_enabled ?? true,
        createdAt: d.created_at,
        updatedAt: d.updated_at,
      }));
    } catch {
      return [];
    }
  },

  /**
   * Create a new Master User / Profile in Supabase
   */
  async createMember(member: Partial<MemberRecord>, adminId?: string): Promise<MemberRecord> {
    const id = member.id || `user-${Date.now()}`;
    const newMember: MemberRecord = {
      id,
      name: member.name || 'New Member',
      displayName: member.displayName || member.name || 'New Member',
      email: member.email || `user_${Date.now()}@modena.com`,
      employeeCode: member.employeeCode || `EMP-${Math.floor(Math.random() * 900000 + 100000)}`,
      avatar: member.avatar || DEFAULT_AVATAR,
      role: member.role || 'member',
      department: member.department || 'Operations',
      jobTitle: member.jobTitle || 'Team Member',
      position: member.position || member.jobTitle || 'Specialist',
      status: member.status || 'ACTIVE',
      timezone: member.timezone || 'Asia/Jakarta',
      notificationEnabled: member.notificationEnabled ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('profiles').insert({
          id: newMember.id,
          full_name: newMember.name,
          display_name: newMember.displayName,
          email: newMember.email,
          employee_code: newMember.employeeCode,
          avatar_url: newMember.avatar,
          role: newMember.role,
          status: newMember.status,
          department: newMember.department,
          job_title: newMember.jobTitle,
          position: newMember.position,
          timezone: newMember.timezone,
          notification_enabled: newMember.notificationEnabled,
          created_by: adminId || null,
        });
      } catch (e) {
        console.error('[memberService] Error creating member in Supabase:', e);
      }
    }

    return newMember;
  },

  /**
   * Update Master User Profile, Role, Department, Status
   */
  async updateMember(memberId: string, updates: Partial<MemberRecord>, adminId?: string): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        const payload: Record<string, any> = {
          updated_at: new Date().toISOString(),
          updated_by: adminId || null,
        };

        if (updates.name !== undefined) payload.full_name = updates.name;
        if (updates.displayName !== undefined) payload.display_name = updates.displayName;
        if (updates.email !== undefined) payload.email = updates.email;
        if (updates.employeeCode !== undefined) payload.employee_code = updates.employeeCode;
        if (updates.avatar !== undefined) payload.avatar_url = updates.avatar;
        if (updates.role !== undefined) payload.role = updates.role;
        if (updates.status !== undefined) payload.status = updates.status;
        if (updates.department !== undefined) payload.department = updates.department;
        if (updates.jobTitle !== undefined) payload.job_title = updates.jobTitle;
        if (updates.position !== undefined) payload.position = updates.position;
        if (updates.timezone !== undefined) payload.timezone = updates.timezone;
        if (updates.notificationEnabled !== undefined) payload.notification_enabled = updates.notificationEnabled;

        await supabase
          .from('profiles')
          .update(payload)
          .eq('id', memberId);
      } catch (e) {
        console.error('[memberService] Error updating member in Supabase:', e);
      }
    }
  },

  /**
   * Soft Deactivate User (Status = INACTIVE)
   * Historical transactions remain intact
   */
  async deactivateMember(memberId: string, adminId?: string): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('profiles')
          .update({ 
            status: 'INACTIVE', 
            updated_at: new Date().toISOString(),
            updated_by: adminId || null 
          })
          .eq('id', memberId);
      } catch (e) {
        console.error('[memberService] Error deactivating member in Supabase:', e);
      }
    }
  },

  /**
   * Delete / Remove Member from Master Users
   * First tries direct delete, if foreign key constraints exist, safely marks as INACTIVE (soft delete)
   */
  async deleteMember(memberId: string, adminId?: string): Promise<{ success: boolean; message?: string }> {
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase
          .from('profiles')
          .delete()
          .eq('id', memberId);

        if (error) {
          // If foreign key constraint prevents hard deletion, perform safe soft-deactivation
          console.warn('[memberService] Foreign key prevented hard delete, performing soft deactivation:', error.message);
          await supabase
            .from('profiles')
            .update({ 
              status: 'INACTIVE', 
              updated_at: new Date().toISOString(),
              updated_by: adminId || null 
            })
            .eq('id', memberId);
          return { success: true, message: 'Member dinonaktifkan (data historis transaksi tetap terlindungi).' };
        }
        return { success: true, message: 'Member berhasil dihapus dari database.' };
      } catch (e: any) {
        console.error('[memberService] Error deleting member in Supabase:', e);
        return { success: false, message: e?.message || 'Gagal menghapus member.' };
      }
    }
    return { success: true, message: 'Member berhasil dihapus.' };
  },

  /**
   * Change User Role (e.g. admin <-> member <-> project_manager)
   */
  async changeMemberRole(memberId: string, newRole: UserRole, adminId?: string): Promise<{ success: boolean; message?: string }> {
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase
          .from('profiles')
          .update({
            role: newRole,
            updated_at: new Date().toISOString(),
            updated_by: adminId || null
          })
          .eq('id', memberId);

        if (error) {
          return { success: false, message: error.message };
        }
        return { success: true, message: `Role member berhasil diubah menjadi ${newRole}.` };
      } catch (e: any) {
        return { success: false, message: e?.message || 'Gagal mengubah role.' };
      }
    }
    return { success: true };
  },

  /**
   * Reactivate User (Status = ACTIVE)
   */
  async reactivateMember(memberId: string, adminId?: string): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('profiles')
          .update({ 
            status: 'ACTIVE', 
            updated_at: new Date().toISOString(),
            updated_by: adminId || null 
          })
          .eq('id', memberId);
      } catch (e) {
        console.error('[memberService] Error reactivating member in Supabase:', e);
      }
    }
  },

  /**
   * Compute Detailed User Metrics from Master and Transaction State
   */
  computeUserDetailMetrics(
    user: User, 
    projects: any[], 
    tasks: any[], 
    meetings: any[], 
    changeRequests: any[], 
    deliverables: any[], 
    documents: any[]
  ): UserDetailMetrics {
    const assignedProjectCount = projects.filter(p => 
      p.managerId === user.id || (p.members || []).some((m: any) => m.userId === user.id)
    ).length;

    const userTasks = tasks.filter(t => 
      t.assigneeId === user.id || 
      t.assignedTo === user.id || 
      (Array.isArray(t.assigneeIds) && t.assigneeIds.includes(user.id))
    );
    const assignedTaskCount = userTasks.length;
    const completedTaskCount = userTasks.filter(t => t.status === 'DONE').length;

    const organizedMeetingCount = meetings.filter(m => m.organizerId === user.id || m.createdById === user.id).length;
    const participatedMeetingCount = meetings.filter(m => 
      (m.participantIds || []).includes(user.id) || (m.participants || []).some((p: any) => p.userId === user.id)
    ).length;

    const submittedCRCount = changeRequests.filter(cr => cr.requestedBy === user.id || cr.requester === user.name).length;
    const ownedDeliverableCount = deliverables.filter(d => d.ownerId === user.id || d.owner === user.name).length;
    const ownedDocCount = documents.filter(doc => doc.ownerId === user.id || doc.authorId === user.id || doc.owner === user.name).length;

    return {
      user,
      assignedProjectCount,
      assignedTaskCount,
      completedTaskCount,
      organizedMeetingCount,
      participatedMeetingCount,
      submittedCRCount,
      ownedDeliverableCount,
      ownedDocCount
    };
  }
};
