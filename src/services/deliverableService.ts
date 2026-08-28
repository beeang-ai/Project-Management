import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  Deliverable, 
  DeliverableStatus, 
  DeliverableQualityStatus, 
  AcceptanceStatus,
  GenericStatusHistory,
  AuditLog
} from '../types';

export function createDeliverableRecord(
  data: {
    projectId: string;
    deliverableName: string;
    description: string;
    owner: string;
    plannedDate: string;
    baselineDate?: string;
  },
  currentUserId: string,
  currentUserName: string
): { deliverable: Deliverable; history: GenericStatusHistory; audit: AuditLog } {
  const now = new Date().toISOString();
  const id = `deliv-${Date.now()}`;
  const deliverableCode = `DEL-${String(Math.floor(Math.random() * 900) + 100)}`;
  const baseline = data.baselineDate || data.plannedDate;

  const deliverable: Deliverable = {
    id,
    projectId: data.projectId,
    deliverableCode,
    deliverableName: data.deliverableName,
    description: data.description,
    owner: data.owner,
    plannedDate: data.plannedDate,
    baselineDate: baseline,
    status: 'PLANNED',
    qualityStatus: 'PENDING',
    acceptanceStatus: 'PENDING',
    createdAt: now,
    updatedAt: now
  };

  const history: GenericStatusHistory = {
    id: `gsh-${Date.now()}`,
    entityType: 'DELIVERABLE',
    entityId: id,
    entityCode: deliverableCode,
    action: 'DELIVERABLE_CREATED',
    newStatus: 'PLANNED',
    performedBy: currentUserId,
    performedByName: currentUserName,
    performedAt: now,
    comment: `Deliverable ${deliverableCode}: ${data.deliverableName} created. Target date: ${data.plannedDate}.`
  };

  const audit: AuditLog = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    userId: currentUserId,
    actionType: 'DELIVERABLE_ACTION',
    targetType: 'DELIVERABLE',
    targetId: id,
    targetName: `${deliverableCode}: ${data.deliverableName}`,
    details: `Created new project deliverable`,
    newValue: 'PLANNED'
  };

  return { deliverable, history, audit };
}

export function updateDeliverableDecision(
  deliverable: Deliverable,
  decision: 'ACCEPTED' | 'REJECTED' | 'SUBMITTED',
  currentUserId: string,
  currentUserName: string,
  qualityStatus: DeliverableQualityStatus = 'PASSED',
  comment?: string
): { updatedDeliverable: Deliverable; history: GenericStatusHistory; audit: AuditLog } {
  const now = new Date().toISOString();
  const todayDate = now.split('T')[0];
  const oldStatus = deliverable.status;

  let newStatus: DeliverableStatus = deliverable.status;
  let acceptanceStatus: AcceptanceStatus = deliverable.acceptanceStatus;
  let acceptedBy = deliverable.acceptedBy;
  let acceptedAt = deliverable.acceptedAt;
  let actualDate = deliverable.actualDate;

  if (decision === 'SUBMITTED') {
    newStatus = 'UNDER_REVIEW';
    acceptanceStatus = 'PENDING';
  } else if (decision === 'ACCEPTED') {
    newStatus = 'ACCEPTED';
    acceptanceStatus = 'ACCEPTED';
    acceptedBy = currentUserName;
    acceptedAt = now;
    actualDate = todayDate;
  } else if (decision === 'REJECTED') {
    newStatus = 'REJECTED';
    acceptanceStatus = 'REJECTED';
  }

  const updatedDeliverable: Deliverable = {
    ...deliverable,
    status: newStatus,
    qualityStatus,
    acceptanceStatus,
    acceptedBy,
    acceptedAt,
    actualDate,
    updatedAt: now
  };

  const history: GenericStatusHistory = {
    id: `gsh-${Date.now()}`,
    entityType: 'DELIVERABLE',
    entityId: deliverable.id,
    entityCode: deliverable.deliverableCode,
    action: `DELIVERABLE_${decision}`,
    oldStatus,
    newStatus,
    performedBy: currentUserId,
    performedByName: currentUserName,
    performedAt: now,
    comment: comment || `Deliverable marked as ${newStatus} with quality status ${qualityStatus}`,
    metadata: { qualityStatus, acceptanceStatus }
  };

  const audit: AuditLog = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    userId: currentUserId,
    actionType: 'DELIVERABLE_ACTION',
    targetType: 'DELIVERABLE',
    targetId: deliverable.id,
    targetName: `${deliverable.deliverableCode}: ${deliverable.deliverableName}`,
    details: `Deliverable transitioned to ${newStatus}`,
    previousValue: oldStatus,
    newValue: newStatus
  };

  return { updatedDeliverable, history, audit };
}

export const deliverableService = {
  async fetchDeliverables(): Promise<Deliverable[]> {
    try {
      if (!isSupabaseConfigured()) return [];

      const { data, error } = await supabase
        .from('deliverables')
        .select('*')
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) return [];

      return data.map((d: any) => ({
        id: d.id,
        projectId: d.project_id,
        deliverableCode: d.deliverable_code,
        deliverableName: d.title || d.deliverable_name,
        description: d.description || '',
        owner: d.assigned_to || d.owner,
        plannedDate: d.planned_due_date || d.planned_date,
        baselineDate: d.planned_due_date || d.baseline_date || d.planned_date,
        actualDate: d.actual_submission_date || d.actual_date,
        status: d.status,
        qualityStatus: d.quality_status || 'PENDING',
        acceptanceStatus: d.acceptance_status || 'PENDING',
        createdAt: d.created_at,
        updatedAt: d.updated_at
      }));
    } catch {
      return [];
    }
  },

  async persistDeliverable(deliv: Deliverable): Promise<void> {
    try {
      if (!isSupabaseConfigured()) return;

      await supabase.from('deliverables').upsert({
        id: deliv.id,
        deliverable_code: deliv.deliverableCode,
        title: deliv.deliverableName,
        description: deliv.description,
        project_id: deliv.projectId,
        assigned_to: deliv.owner,
        status: deliv.status,
        planned_due_date: deliv.plannedDate,
        actual_submission_date: deliv.actualDate || null,
        created_at: deliv.createdAt,
        updated_at: deliv.updatedAt
      }, { onConflict: 'id' });
    } catch (e) {
      console.warn('Error persisting deliverable:', e);
    }
  }
};
