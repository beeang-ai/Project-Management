import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  ChangeRequest, 
  ChangeRequestStatus, 
  GenericStatusHistory, 
  AuditLog 
} from '../types';

export const changeRequestService = {
  /**
   * Fetch all Change Requests from Supabase (or offline clean state)
   * Canonical endpoint: /rest/v1/change_requests
   * Strict adherence: 0 sample/mock fallback on empty database.
   */
  async fetchChangeRequests(projectId?: string): Promise<{ data: ChangeRequest[]; error: string | null; isUnavailable?: boolean }> {
    if (!isSupabaseConfigured()) {
      const saved = localStorage.getItem('beeang_change_requests_v2');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          return { data: Array.isArray(parsed) ? parsed : [], error: null };
        } catch {
          return { data: [], error: null };
        }
      }
      const isClean = localStorage.getItem('beeang_is_clean_empty') === 'true';
      return { data: isClean ? [] : [], error: null };
    }

    try {
      let query = supabase
        .from('change_requests')
        .select(`
          *,
          change_request_assignees (*)
        `)
        .order('created_at', { ascending: false });

      if (projectId && projectId !== 'ALL') {
        query = query.eq('project_id', projectId);
      }

      const { data, error, status } = await query;

      if (error) {
        if (status === 404 || error.code === 'PGRST205' || error.message.includes('not found')) {
          console.warn('[changeRequestService] Table change_requests not found in Supabase schema cache.');
          return { 
            data: [], 
            error: 'Change Request data source is unavailable. Database schema migration required.',
            isUnavailable: true 
          };
        }
        console.error('[changeRequestService] Error fetching change_requests:', error);
        return { data: [], error: error.message };
      }

      if (!data || data.length === 0) {
        return { data: [], error: null };
      }

      const mapped: ChangeRequest[] = data.map((d: any) => {
        const directAssigneeIds = (d.change_request_assignees || [])
          .map((a: any) => a.user_id)
          .filter(Boolean);
        const resolvedAssigneeIds = directAssigneeIds.length > 0
          ? directAssigneeIds
          : (d.assigned_to ? [d.assigned_to] : []);
        const primaryAssignee = resolvedAssigneeIds[0] || d.assigned_to || undefined;

        return {
          id: d.id,
          crNumber: d.cr_number || d.request_code || d.id,
          projectId: d.project_id,
          title: d.title,
          description: d.description || '',
          requester: d.requester || d.requested_by || 'Unknown',
          requestDate: d.request_date || d.requested_date || d.created_at,
          impact: (d.impact || 'MEDIUM') as any,
          priority: (d.priority || 'MEDIUM') as any,
          reason: d.reason || d.justification || '',
          businessImpact: d.business_impact || '',
          technicalImpact: d.technical_impact || '',
          costImpact: Number(d.cost_impact) || 0,
          timelineImpactDays: Number(d.timeline_impact_days || d.schedule_impact_days) || 0,
          requestedBy: d.requested_by || d.requester || 'User',
          assignedTo: primaryAssignee,
          assigneeIds: resolvedAssigneeIds,
          reviewedBy: d.reviewed_by,
          approvedBy: d.approved_by,
          approvedAt: d.approved_at || d.approved_date,
          implementedAt: d.implemented_at || d.completed_date,
          closedAt: d.closed_at,
          status: (d.status || 'SUBMITTED') as ChangeRequestStatus,
          createdAt: d.created_at,
          updatedAt: d.updated_at,
        };
      });

      return { data: mapped, error: null };
    } catch (err: any) {
      console.error('[changeRequestService] Network / query exception:', err);
      return { data: [], error: err?.message || 'Network fetch failed.' };
    }
  },

  /**
   * Create a new Change Request in Supabase and update local store
   */
  async createChangeRequest(cr: ChangeRequest): Promise<{ success: boolean; data?: ChangeRequest; error?: string }> {
    const rawAssigneeIds = Array.isArray(cr.assigneeIds) && cr.assigneeIds.length > 0
      ? Array.from(new Set(cr.assigneeIds.filter(Boolean)))
      : (cr.assignedTo ? [cr.assignedTo] : []);
    const primaryAssignee = rawAssigneeIds[0] || cr.assignedTo || null;

    if (isSupabaseConfigured()) {
      try {
        const payload = {
          id: cr.id,
          project_id: cr.projectId,
          cr_number: cr.crNumber,
          request_code: cr.crNumber,
          title: cr.title,
          description: cr.description,
          request_type: 'SCOPE',
          change_type: 'SCOPE',
          priority: cr.priority,
          status: cr.status,
          requested_by: cr.requestedBy,
          assigned_to: primaryAssignee,
          requester: cr.requester,
          department: 'Digital Transformation',
          request_date: cr.requestDate,
          requested_date: cr.requestDate,
          reason: cr.reason,
          justification: cr.reason,
          business_impact: cr.businessImpact,
          technical_impact: cr.technicalImpact,
          cost_impact: cr.costImpact,
          timeline_impact_days: cr.timelineImpactDays,
          schedule_impact_days: cr.timelineImpactDays,
          created_at: cr.createdAt || new Date().toISOString(),
          updated_at: cr.updatedAt || new Date().toISOString(),
        };

        const { data, error } = await supabase
          .from('change_requests')
          .insert(payload)
          .select()
          .single();

        if (error) {
          console.error('[changeRequestService] Error inserting change_request:', error);
          return { success: false, error: error.message };
        }

        // Insert into change_request_assignees junction table
        if (rawAssigneeIds.length > 0) {
          const rows = rawAssigneeIds.map(uid => ({
            change_request_id: cr.id,
            user_id: uid,
            role: 'assignee'
          }));
          await supabase.from('change_request_assignees').upsert(rows, { onConflict: 'change_request_id,user_id' });
        }

        return { success: true, data: cr };
      } catch (err: any) {
        console.error('[changeRequestService] Exception creating change_request:', err);
        return { success: false, error: err?.message };
      }
    }

    return { success: true, data: cr };
  },

  /**
   * Update existing Change Request in Supabase
   */
  async updateChangeRequest(id: string, updates: Partial<ChangeRequest>): Promise<{ success: boolean; error?: string }> {
    if (isSupabaseConfigured()) {
      try {
        const payload: Record<string, any> = {
          updated_at: new Date().toISOString()
        };

        if (updates.status !== undefined) payload.status = updates.status;
        if (updates.title !== undefined) payload.title = updates.title;
        if (updates.description !== undefined) payload.description = updates.description;
        if (updates.priority !== undefined) payload.priority = updates.priority;
        if (updates.approvedBy !== undefined) payload.approved_by = updates.approvedBy;
        if (updates.approvedAt !== undefined) {
          payload.approved_at = updates.approvedAt;
          payload.approved_date = updates.approvedAt;
        }
        if (updates.implementedAt !== undefined) {
          payload.implemented_at = updates.implementedAt;
          payload.completed_date = updates.implementedAt;
        }
        if (updates.closedAt !== undefined) payload.closed_at = updates.closedAt;

        if (updates.assigneeIds && updates.assigneeIds.length > 0) {
          payload.assigned_to = updates.assigneeIds[0];
        } else if (updates.assignedTo !== undefined) {
          payload.assigned_to = updates.assignedTo;
        }

        const { error } = await supabase
          .from('change_requests')
          .update(payload)
          .eq('id', id);

        if (error) {
          console.error('[changeRequestService] Error updating change_request:', error);
          return { success: false, error: error.message };
        }

        // Sync change_request_assignees junction table
        if (updates.assigneeIds) {
          const uniqueIds = Array.from(new Set(updates.assigneeIds.filter(Boolean)));
          await supabase.from('change_request_assignees').delete().eq('change_request_id', id);
          if (uniqueIds.length > 0) {
            const rows = uniqueIds.map(uid => ({
              change_request_id: id,
              user_id: uid,
              role: 'assignee'
            }));
            await supabase.from('change_request_assignees').insert(rows);
          }
        } else if (updates.assignedTo) {
          await supabase.from('change_request_assignees').delete().eq('change_request_id', id);
          await supabase.from('change_request_assignees').insert([{
            change_request_id: id,
            user_id: updates.assignedTo,
            role: 'assignee'
          }]);
        }

        return { success: true };
      } catch (err: any) {
        console.error('[changeRequestService] Exception updating change_request:', err);
        return { success: false, error: err?.message };
      }
    }

    return { success: true };
  },

  /**
   * Delete Change Request from Supabase
   */
  async deleteChangeRequest(id: string): Promise<{ success: boolean; error?: string }> {
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase
          .from('change_requests')
          .delete()
          .eq('id', id);

        if (error) {
          console.error('[changeRequestService] Error deleting change_request:', error);
          return { success: false, error: error.message };
        }

        return { success: true };
      } catch (err: any) {
        console.error('[changeRequestService] Exception deleting change_request:', err);
        return { success: false, error: err?.message };
      }
    }

    return { success: true };
  }
};

/**
 * Record builder helpers for consistent transactional history and audit logging
 */
export function createChangeRequestRecord(
  data: {
    projectId: string;
    title: string;
    description: string;
    requester: string;
    impact: 'HIGH' | 'MEDIUM' | 'LOW';
    priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    reason: string;
    businessImpact: string;
    technicalImpact: string;
    costImpact: number;
    timelineImpactDays: number;
    assignedTo?: string;
    assigneeIds?: string[];
  },
  currentUserId: string,
  currentUserName: string
): { changeRequest: ChangeRequest; history: GenericStatusHistory; audit: AuditLog } {
  const now = new Date().toISOString();
  const id = `cr-${Date.now()}`;
  const crNumber = `CR-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`;

  const rawAssigneeIds = Array.isArray(data.assigneeIds) && data.assigneeIds.length > 0
    ? Array.from(new Set(data.assigneeIds.filter(Boolean)))
    : (data.assignedTo ? [data.assignedTo] : []);
  const primaryAssignee = rawAssigneeIds[0] || data.assignedTo;

  const changeRequest: ChangeRequest = {
    id,
    crNumber,
    projectId: data.projectId,
    title: data.title,
    description: data.description,
    requester: data.requester,
    requestDate: now,
    impact: data.impact,
    priority: data.priority,
    reason: data.reason,
    businessImpact: data.businessImpact,
    technicalImpact: data.technicalImpact,
    costImpact: data.costImpact,
    timelineImpactDays: data.timelineImpactDays,
    requestedBy: currentUserName,
    assignedTo: primaryAssignee,
    assigneeIds: rawAssigneeIds,
    status: 'SUBMITTED',
    createdAt: now,
    updatedAt: now
  };

  const history: GenericStatusHistory = {
    id: `gsh-${Date.now()}`,
    entityType: 'CHANGE_REQUEST',
    entityId: id,
    entityCode: crNumber,
    action: 'CHANGE_REQUEST_SUBMITTED',
    newStatus: 'SUBMITTED',
    performedBy: currentUserId,
    performedByName: currentUserName,
    performedAt: now,
    comment: `Change Request ${crNumber} submitted: ${data.title}. Cost Impact: Rp ${data.costImpact.toLocaleString()}, Timeline Impact: +${data.timelineImpactDays} days.`,
    metadata: { costImpact: data.costImpact, timelineImpactDays: data.timelineImpactDays }
  };

  const audit: AuditLog = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    userId: currentUserId,
    actionType: 'CHANGE_REQUEST_ACTION',
    targetType: 'CHANGE_REQUEST',
    targetId: id,
    targetName: `${crNumber}: ${data.title}`,
    details: `Submitted new change request with +${data.timelineImpactDays} days timeline impact`,
    newValue: 'SUBMITTED'
  };

  return { changeRequest, history, audit };
}

export function updateChangeRequestStatus(
  cr: ChangeRequest,
  newStatus: ChangeRequestStatus,
  currentUserId: string,
  currentUserName: string,
  comment?: string
): { updatedCr: ChangeRequest; history: GenericStatusHistory; audit: AuditLog } {
  const now = new Date().toISOString();
  const oldStatus = cr.status;

  const updatedCr: ChangeRequest = { ...cr, status: newStatus, updatedAt: now };

  if (newStatus === 'APPROVED') {
    updatedCr.approvedAt = now;
    updatedCr.approvedBy = currentUserName;
  } else if (newStatus === 'IMPLEMENTED') {
    updatedCr.implementedAt = now;
  } else if (newStatus === 'CLOSED') {
    updatedCr.closedAt = now;
  }

  const history: GenericStatusHistory = {
    id: `gsh-${Date.now()}`,
    entityType: 'CHANGE_REQUEST',
    entityId: cr.id,
    entityCode: cr.crNumber,
    action: `CR_${newStatus}`,
    oldStatus,
    newStatus,
    performedBy: currentUserId,
    performedByName: currentUserName,
    performedAt: now,
    comment: comment || `Change Request transitioned from ${oldStatus} to ${newStatus}`,
    metadata: { approvedBy: updatedCr.approvedBy }
  };

  const audit: AuditLog = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    userId: currentUserId,
    actionType: 'CHANGE_REQUEST_ACTION',
    targetType: 'CHANGE_REQUEST',
    targetId: cr.id,
    targetName: `${cr.crNumber}: ${cr.title}`,
    details: `Change Request status moved to ${newStatus}`,
    previousValue: oldStatus,
    newValue: newStatus
  };

  return { updatedCr, history, audit };
}
