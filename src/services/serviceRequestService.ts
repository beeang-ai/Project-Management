import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  ServiceRequest, 
  ServiceRequestStatus, 
  ServiceRequestPriority, 
  ServiceRequestSeverity,
  GenericStatusHistory,
  AuditLog
} from '../types';

export const SLA_TARGET_HOURS: Record<ServiceRequestPriority, number> = {
  CRITICAL: 4,  // 4 Business Hours
  HIGH: 8,      // 1 Business Day (8h)
  MEDIUM: 24,   // 3 Business Days (24h)
  LOW: 48       // 6 Business Days (48h)
};

export function createServiceRequestRecord(
  data: {
    title: string;
    description: string;
    requester: string;
    department: string;
    category: string;
    subcategory?: string;
    priority: ServiceRequestPriority;
    severity: ServiceRequestSeverity;
    assignedTo?: string;
    assigneeIds?: string[];
    team: string;
    projectId?: string;
  },
  currentUserId: string,
  currentUserName: string
): { serviceRequest: ServiceRequest; history: GenericStatusHistory; audit: AuditLog } {
  const now = new Date().toISOString();
  const id = `sr-${Date.now()}`;
  const requestNumber = `SR-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`;
  const slaTarget = SLA_TARGET_HOURS[data.priority] || 24;

  // Calculate due date (approximate calendar target)
  const dueDate = new Date();
  dueDate.setHours(dueDate.getHours() + slaTarget * 2);
  const dueAt = dueDate.toISOString();

  const rawAssigneeIds = Array.isArray(data.assigneeIds) && data.assigneeIds.length > 0
    ? Array.from(new Set(data.assigneeIds.filter(Boolean)))
    : (data.assignedTo ? [data.assignedTo] : []);
  const primaryAssignee = rawAssigneeIds[0] || data.assignedTo;

  const serviceRequest: ServiceRequest = {
    id,
    requestNumber,
    title: data.title,
    description: data.description,
    requester: data.requester,
    department: data.department,
    category: data.category,
    subcategory: data.subcategory,
    priority: data.priority,
    severity: data.severity,
    assignedTo: primaryAssignee,
    assigneeIds: rawAssigneeIds,
    team: data.team,
    projectId: data.projectId,
    createdAt: now,
    assignedAt: primaryAssignee ? now : undefined,
    dueAt,
    status: primaryAssignee ? 'ASSIGNED' : 'NEW',
    slaTargetHours: slaTarget,
    slaStatus: 'IN_PROGRESS'
  };

  const history: GenericStatusHistory = {
    id: `gsh-${Date.now()}`,
    entityType: 'SERVICE_REQUEST',
    entityId: id,
    entityCode: requestNumber,
    action: 'SERVICE_REQUEST_CREATED',
    newStatus: serviceRequest.status,
    performedBy: currentUserId,
    performedByName: currentUserName,
    performedAt: now,
    comment: `Service request ${requestNumber} created with priority ${data.priority}.`,
    metadata: { priority: data.priority, category: data.category }
  };

  const audit: AuditLog = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    userId: currentUserId,
    actionType: 'SERVICE_REQUEST_ACTION',
    targetType: 'SERVICE_REQUEST',
    targetId: id,
    targetName: `${requestNumber}: ${data.title}`,
    details: `Created new service request ${requestNumber}`,
    newValue: serviceRequest.status
  };

  return { serviceRequest, history, audit };
}

export function updateServiceRequestStatus(
  sr: ServiceRequest,
  newStatus: ServiceRequestStatus,
  currentUserId: string,
  currentUserName: string,
  resolutionNote?: string,
  rootCause?: string
): { updatedSr: ServiceRequest; history: GenericStatusHistory; audit: AuditLog } {
  const now = new Date().toISOString();
  const oldStatus = sr.status;

  const updatedSr: ServiceRequest = { ...sr, status: newStatus };

  if (newStatus === 'ASSIGNED' && !updatedSr.assignedAt) {
    updatedSr.assignedAt = now;
  } else if (newStatus === 'IN_PROGRESS' && !updatedSr.inProgressAt) {
    updatedSr.inProgressAt = now;
    if (!updatedSr.acknowledgedAt) updatedSr.acknowledgedAt = now;
  } else if (newStatus === 'RESOLVED') {
    updatedSr.resolvedAt = now;
    if (resolutionNote) updatedSr.resolution = resolutionNote;
    if (rootCause) updatedSr.rootCause = rootCause;
    // Check SLA
    const created = new Date(sr.createdAt).getTime();
    const resolved = new Date(now).getTime();
    const elapsedHours = (resolved - created) / (1000 * 60 * 60);
    updatedSr.slaStatus = elapsedHours <= sr.slaTargetHours * 3 ? 'ACHIEVED' : 'BREACHED';
  } else if (newStatus === 'CLOSED') {
    updatedSr.closedAt = now;
    if (!updatedSr.resolvedAt) updatedSr.resolvedAt = now;
  }

  const history: GenericStatusHistory = {
    id: `gsh-${Date.now()}`,
    entityType: 'SERVICE_REQUEST',
    entityId: sr.id,
    entityCode: sr.requestNumber,
    action: `STATUS_CHANGE_${newStatus}`,
    oldStatus,
    newStatus,
    performedBy: currentUserId,
    performedByName: currentUserName,
    performedAt: now,
    comment: resolutionNote || `Status changed from ${oldStatus} to ${newStatus}`,
    metadata: { resolutionNote, rootCause }
  };

  const audit: AuditLog = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    userId: currentUserId,
    actionType: 'SERVICE_REQUEST_ACTION',
    targetType: 'SERVICE_REQUEST',
    targetId: sr.id,
    targetName: `${sr.requestNumber}: ${sr.title}`,
    details: `Status transitioned ${oldStatus} -> ${newStatus}`,
    previousValue: oldStatus,
    newValue: newStatus
  };

  return { updatedSr, history, audit };
}

export const serviceRequestService = {
  async fetchServiceRequests(): Promise<ServiceRequest[]> {
    try {
      if (!isSupabaseConfigured()) return [];

      const { data, error } = await supabase
        .from('service_requests')
        .select(`
          *,
          service_request_assignees (*)
        `)
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) return [];

      return data.map((d: any) => {
        const directAssigneeIds = (d.service_request_assignees || [])
          .map((a: any) => a.user_id)
          .filter(Boolean);
        const resolvedAssigneeIds = directAssigneeIds.length > 0
          ? directAssigneeIds
          : (d.assigned_to ? [d.assigned_to] : []);
        const primaryAssignee = resolvedAssigneeIds[0] || d.assigned_to || undefined;

        return {
          id: d.id,
          requestNumber: d.request_number,
          title: d.title,
          description: d.description || '',
          requester: d.requester,
          department: d.department,
          category: d.category,
          subcategory: d.subcategory,
          priority: d.priority,
          severity: d.severity,
          status: d.status,
          assignedTo: primaryAssignee,
          assigneeIds: resolvedAssigneeIds,
          team: d.team,
          projectId: d.project_id,
          createdAt: d.created_at,
          assignedAt: d.assigned_at,
          inProgressAt: d.in_progress_at,
          resolvedAt: d.resolved_at,
          closedAt: d.closed_at,
          dueAt: d.due_at,
          slaTargetHours: Number(d.sla_target_hours) || 24,
          resolution: d.resolution_notes || undefined,
          rootCause: d.root_cause,
          slaStatus: d.resolved_at 
            ? ((new Date(d.resolved_at).getTime() - new Date(d.created_at).getTime()) <= (d.sla_target_hours || 24) * 3600000 ? 'ACHIEVED' : 'BREACHED')
            : 'IN_PROGRESS'
        };
      });
    } catch {
      return [];
    }
  },

  async persistServiceRequest(sr: ServiceRequest): Promise<void> {
    try {
      if (!isSupabaseConfigured()) return;

      const rawAssigneeIds = Array.isArray(sr.assigneeIds) && sr.assigneeIds.length > 0
        ? Array.from(new Set(sr.assigneeIds.filter(Boolean)))
        : (sr.assignedTo ? [sr.assignedTo] : []);
      const primaryAssignee = rawAssigneeIds[0] || sr.assignedTo || null;

      await supabase.from('service_requests').upsert({
        id: sr.id,
        request_number: sr.requestNumber,
        title: sr.title,
        description: sr.description,
        requester: sr.requester,
        department: sr.department,
        category: sr.category,
        subcategory: sr.subcategory || null,
        priority: sr.priority,
        severity: sr.severity,
        status: sr.status,
        assigned_to: primaryAssignee,
        team: sr.team,
        project_id: sr.projectId || null,
        created_at: sr.createdAt,
        assigned_at: sr.assignedAt || null,
        in_progress_at: sr.inProgressAt || null,
        resolved_at: sr.resolvedAt || null,
        closed_at: sr.closedAt || null,
        due_at: sr.dueAt || null,
        sla_target_hours: sr.slaTargetHours,
        resolution_notes: sr.resolution || null,
        root_cause: sr.rootCause || null
      }, { onConflict: 'id' });

      // Synchronize service_request_assignees junction table
      await supabase.from('service_request_assignees').delete().eq('service_request_id', sr.id);
      if (rawAssigneeIds.length > 0) {
        const rows = rawAssigneeIds.map(uid => ({
          service_request_id: sr.id,
          user_id: uid,
          role: 'assignee'
        }));
        await supabase.from('service_request_assignees').insert(rows);
      }
    } catch (e) {
      console.warn('Error persisting service request:', e);
    }
  }
};
