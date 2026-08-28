import { 
  ServiceRequest, 
  Project, 
  Task, 
  Deliverable, 
  ChangeRequest, 
  RequirementDocument, 
  DocumentApprovalHistory, 
  Meeting, 
  GenericStatusHistory,
  AuditLog
} from '../types';

export function convertToCSV(data: Record<string, any>[]): string {
  if (data.length === 0) return '';
  const headers = Object.keys(data[0]);
  const rows = data.map(obj => 
    headers.map(header => {
      let val = obj[header];
      if (val === null || val === undefined) val = '';
      else if (typeof val === 'object') val = JSON.stringify(val);
      else val = String(val);
      // Escape double quotes
      return `"${val.replace(/"/g, '""')}"`;
    }).join(',')
  );
  return [headers.join(','), ...rows].join('\r\n');
}

export function downloadFile(content: string, filename: string, mimeType: string = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRawData(
  datasetKey: 'service_requests' | 'projects' | 'tasks' | 'deliverables' | 'change_requests' | 'requirement_documents' | 'approval_history' | 'meetings' | 'activity_logs',
  data: {
    serviceRequests: ServiceRequest[];
    projects: Project[];
    tasks: Task[];
    deliverables: Deliverable[];
    changeRequests: ChangeRequest[];
    requirementDocuments: RequirementDocument[];
    approvalHistories: DocumentApprovalHistory[];
    meetings: Meeting[];
    activityLogs: GenericStatusHistory[];
  },
  format: 'csv' | 'json' = 'csv'
) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  let exportArray: Record<string, any>[] = [];
  let filename = `beeang_${datasetKey}_${timestamp}.${format}`;

  switch (datasetKey) {
    case 'service_requests':
      exportArray = data.serviceRequests.map(sr => ({
        request_id: sr.id,
        request_number: sr.requestNumber,
        title: sr.title,
        description: sr.description,
        requester: sr.requester,
        department: sr.department,
        category: sr.category,
        subcategory: sr.subcategory || '',
        priority: sr.priority,
        severity: sr.severity,
        assigned_to: sr.assignedTo || '',
        team: sr.team,
        project_id: sr.projectId || '',
        created_at: sr.createdAt,
        acknowledged_at: sr.acknowledgedAt || '',
        assigned_at: sr.assignedAt || '',
        in_progress_at: sr.inProgressAt || '',
        resolved_at: sr.resolvedAt || '',
        closed_at: sr.closedAt || '',
        due_at: sr.dueAt,
        status: sr.status,
        sla_target_hours: sr.slaTargetHours,
        sla_status: sr.slaStatus,
        resolution: sr.resolution || '',
        root_cause: sr.rootCause || ''
      }));
      break;

    case 'projects':
      exportArray = data.projects.map(p => ({
        project_id: p.id,
        project_code: p.code,
        project_name: p.name,
        category: p.category,
        status: p.status,
        start_date: p.startDate,
        target_end_date: p.targetEndDate,
        manager_id: p.managerId,
        budget: p.budget,
        spent_budget: p.spentBudget,
        health: p.health,
        health_reason: p.healthReason || '',
        member_count: (p.members || []).length,
        milestone_count: (p.milestones || []).length
      }));
      break;

    case 'tasks':
      exportArray = data.tasks.map(t => ({
        task_id: t.id,
        task_code: t.taskCode,
        project_id: t.projectId,
        title: t.title,
        description: t.description,
        assignee_id: t.assigneeId,
        reviewer_id: t.reviewerId || '',
        created_by_id: t.createdById,
        priority: t.priority,
        status: t.status,
        start_date: t.startDate,
        due_date: t.dueDate,
        due_time: t.dueTime || '',
        completed_date: t.completedDate || '',
        estimated_hours: t.estimatedHours,
        actual_hours: t.actualHours,
        progress: t.progress,
        blocked_reason: t.blockedReason || '',
        waiting_for: t.waitingFor || '',
        source_meeting_id: t.sourceMeetingId || '',
        created_at: t.createdAt,
        updated_at: t.updatedAt
      }));
      break;

    case 'deliverables':
      exportArray = data.deliverables.map(d => ({
        deliverable_id: d.id,
        project_id: d.projectId,
        deliverable_code: d.deliverableCode,
        deliverable_name: d.deliverableName,
        description: d.description,
        owner: d.owner,
        planned_date: d.plannedDate,
        baseline_date: d.baselineDate,
        actual_date: d.actualDate || '',
        status: d.status,
        quality_status: d.qualityStatus,
        acceptance_status: d.acceptanceStatus,
        accepted_by: d.acceptedBy || '',
        accepted_at: d.acceptedAt || '',
        created_at: d.createdAt,
        updated_at: d.updatedAt
      }));
      break;

    case 'change_requests':
      exportArray = data.changeRequests.map(cr => ({
        cr_id: cr.id,
        cr_number: cr.crNumber,
        project_id: cr.projectId,
        title: cr.title,
        description: cr.description,
        requester: cr.requester,
        request_date: cr.requestDate,
        impact: cr.impact,
        priority: cr.priority,
        reason: cr.reason,
        business_impact: cr.businessImpact,
        technical_impact: cr.technicalImpact,
        cost_impact: cr.costImpact,
        timeline_impact_days: cr.timelineImpactDays,
        requested_by: cr.requestedBy,
        reviewed_by: cr.reviewedBy || '',
        approved_by: cr.approvedBy || '',
        approved_at: cr.approvedAt || '',
        implemented_at: cr.implementedAt || '',
        closed_at: cr.closedAt || '',
        status: cr.status,
        created_at: cr.createdAt,
        updated_at: cr.updatedAt
      }));
      break;

    case 'requirement_documents':
      exportArray = data.requirementDocuments.map(doc => ({
        document_id: doc.id,
        document_number: doc.documentNumber,
        document_type: doc.documentType,
        project_id: doc.projectId,
        title: doc.title,
        version: doc.version,
        version_number: doc.versionNumber,
        owner: doc.owner,
        author: doc.author,
        created_at: doc.createdAt,
        submitted_at: doc.submittedAt || '',
        review_started_at: doc.reviewStartedAt || '',
        review_completed_at: doc.reviewCompletedAt || '',
        approved_at: doc.approvedAt || '',
        rejected_at: doc.rejectedAt || '',
        effective_date: doc.effectiveDate || '',
        status: doc.status,
        summary: doc.summary || ''
      }));
      break;

    case 'approval_history':
      exportArray = data.approvalHistories.map(h => ({
        approval_id: h.id,
        document_id: h.documentId,
        approver_id: h.approverId,
        approver_name: h.approverName,
        approver_role: h.approverRole,
        approval_level: h.approvalLevel,
        assigned_at: h.assignedAt,
        started_at: h.startedAt || '',
        approved_at: h.approvedAt || '',
        rejected_at: h.rejectedAt || '',
        status: h.status,
        comment: h.comment || ''
      }));
      break;

    case 'meetings':
      exportArray = data.meetings.map(m => ({
        meeting_id: m.id,
        title: m.title,
        project_id: m.projectId,
        date: m.date,
        start_time: m.startTime,
        end_time: m.endTime,
        location: m.location,
        organizer_id: m.organizerId,
        agenda: m.agenda,
        status: m.status,
        source: m.source,
        action_items_count: (m.actionItems || []).length,
        created_at: m.createdAt
      }));
      break;

    case 'activity_logs':
      exportArray = data.activityLogs.map(log => ({
        event_id: log.id,
        entity_type: log.entityType,
        entity_id: log.entityId,
        entity_code: log.entityCode,
        action: log.action,
        old_status: log.oldStatus || '',
        new_status: log.newStatus,
        performed_by: log.performedBy,
        performed_by_name: log.performedByName,
        performed_at: log.performedAt,
        comment: log.comment || '',
        metadata: JSON.stringify(log.metadata || {})
      }));
      break;
  }

  if (format === 'json') {
    downloadFile(JSON.stringify(exportArray, null, 2), filename, 'application/json');
  } else {
    const csv = convertToCSV(exportArray);
    downloadFile(csv, filename, 'text/csv;charset=utf-8;');
  }
}
