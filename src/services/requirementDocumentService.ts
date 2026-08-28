import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  RequirementDocument, 
  RequirementDocStatus, 
  RequirementDocType,
  DocumentApprovalHistory, 
  ApprovalStepStatus,
  GenericStatusHistory, 
  AuditLog 
} from '../types';

export function createRequirementDocumentRecord(
  data: {
    projectId: string;
    documentType: RequirementDocType;
    title: string;
    owner: string;
    author: string;
    summary?: string;
    fileUrl?: string;
    documentNumber?: string;
    versionNumber?: number;
  },
  currentUserId: string,
  currentUserName: string
): { document: RequirementDocument; history: GenericStatusHistory; audit: AuditLog } {
  const now = new Date().toISOString();
  const id = `doc-${Date.now()}`;
  const versionNum = data.versionNumber || 1;
  const versionStr = `v${versionNum}.0`;
  const documentNumber = data.documentNumber || `${data.documentType}-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`;

  const document: RequirementDocument = {
    id,
    documentNumber,
    documentType: data.documentType,
    projectId: data.projectId,
    title: data.title,
    version: versionStr,
    versionNumber: versionNum,
    owner: data.owner,
    author: data.author,
    createdAt: now,
    status: 'DRAFT',
    summary: data.summary,
    fileUrl: data.fileUrl
  };

  const history: GenericStatusHistory = {
    id: `gsh-${Date.now()}`,
    entityType: 'REQUIREMENT_DOCUMENT',
    entityId: id,
    entityCode: `${documentNumber} ${versionStr}`,
    action: 'DOCUMENT_CREATED',
    newStatus: 'DRAFT',
    performedBy: currentUserId,
    performedByName: currentUserName,
    performedAt: now,
    comment: `Requirement Document ${documentNumber} (${versionStr}) created in DRAFT state.`
  };

  const audit: AuditLog = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    userId: currentUserId,
    actionType: 'DOCUMENT_ACTION',
    targetType: 'DOCUMENT',
    targetId: id,
    targetName: `${documentNumber} (${versionStr}): ${data.title}`,
    details: `Created new requirement document version`,
    newValue: 'DRAFT'
  };

  return { document, history, audit };
}

export function submitDocumentForApproval(
  document: RequirementDocument,
  approvers: Array<{ id: string; name: string; role: string; level: number }>,
  currentUserId: string,
  currentUserName: string
): { 
  updatedDoc: RequirementDocument; 
  approvalSteps: DocumentApprovalHistory[]; 
  history: GenericStatusHistory; 
  audit: AuditLog 
} {
  const now = new Date().toISOString();
  const updatedDoc: RequirementDocument = {
    ...document,
    status: 'SUBMITTED',
    submittedAt: now,
    reviewStartedAt: now
  };

  const approvalSteps: DocumentApprovalHistory[] = approvers.map((app, index) => ({
    id: `appr-${Date.now()}-${index}`,
    documentId: document.id,
    approverId: app.id,
    approverName: app.name,
    approverRole: app.role,
    approvalLevel: app.level,
    assignedAt: now,
    status: 'PENDING'
  }));

  const history: GenericStatusHistory = {
    id: `gsh-${Date.now()}`,
    entityType: 'REQUIREMENT_DOCUMENT',
    entityId: document.id,
    entityCode: `${document.documentNumber} ${document.version}`,
    action: 'DOCUMENT_SUBMITTED_FOR_APPROVAL',
    oldStatus: document.status,
    newStatus: 'SUBMITTED',
    performedBy: currentUserId,
    performedByName: currentUserName,
    performedAt: now,
    comment: `Document submitted for ${approvers.length}-level formal approval.`
  };

  const audit: AuditLog = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    userId: currentUserId,
    actionType: 'DOCUMENT_ACTION',
    targetType: 'DOCUMENT',
    targetId: document.id,
    targetName: `${document.documentNumber} (${document.version}): ${document.title}`,
    details: `Submitted for approval with ${approvers.length} approvers`,
    previousValue: document.status,
    newValue: 'SUBMITTED'
  };

  return { updatedDoc, approvalSteps, history, audit };
}

export function processApproverDecision(
  document: RequirementDocument,
  allDocumentSteps: DocumentApprovalHistory[],
  currentStepId: string,
  decision: 'APPROVED' | 'REJECTED' | 'REVISION_REQUIRED',
  comment: string,
  currentUserId: string,
  currentUserName: string
): { 
  updatedDoc: RequirementDocument; 
  updatedSteps: DocumentApprovalHistory[]; 
  history: GenericStatusHistory; 
  audit: AuditLog 
} {
  const now = new Date().toISOString();

  const updatedSteps = allDocumentSteps.map(step => {
    if (step.id === currentStepId) {
      return {
        ...step,
        status: decision === 'APPROVED' ? 'APPROVED' : 'REJECTED' as ApprovalStepStatus,
        approvedAt: decision === 'APPROVED' ? now : undefined,
        rejectedAt: decision !== 'APPROVED' ? now : undefined,
        comment
      };
    }
    return step;
  });

  const allApproved = updatedSteps.every(s => s.status === 'APPROVED');
  const hasRejected = updatedSteps.some(s => s.status === 'REJECTED');

  let newDocStatus: RequirementDocStatus = 'UNDER_REVIEW';
  let approvedAt = document.approvedAt;
  let rejectedAt = document.rejectedAt;

  if (decision === 'REVISION_REQUIRED') {
    newDocStatus = 'REVISION_REQUIRED';
  } else if (hasRejected) {
    newDocStatus = 'REJECTED';
    rejectedAt = now;
  } else if (allApproved) {
    newDocStatus = 'APPROVED';
    approvedAt = now;
  }

  const updatedDoc: RequirementDocument = {
    ...document,
    status: newDocStatus,
    approvedAt,
    rejectedAt,
    reviewCompletedAt: (allApproved || hasRejected || decision === 'REVISION_REQUIRED') ? now : undefined
  };

  const history: GenericStatusHistory = {
    id: `gsh-${Date.now()}`,
    entityType: 'DOCUMENT_APPROVAL',
    entityId: currentStepId,
    entityCode: `${document.documentNumber} ${document.version}`,
    action: `APPROVAL_${decision}`,
    oldStatus: 'PENDING',
    newStatus: decision,
    performedBy: currentUserId,
    performedByName: currentUserName,
    performedAt: now,
    comment: comment || `Approver signed off with decision: ${decision}`,
    metadata: { documentId: document.id, docStatus: newDocStatus }
  };

  const audit: AuditLog = {
    id: `audit-${Date.now()}`,
    timestamp: now,
    userId: currentUserId,
    actionType: 'DOCUMENT_ACTION',
    targetType: 'DOCUMENT',
    targetId: document.id,
    targetName: `${document.documentNumber} (${document.version})`,
    details: `Approver decision: ${decision}. Document is now ${newDocStatus}.`,
    previousValue: document.status,
    newValue: newDocStatus
  };

  return { updatedDoc, updatedSteps, history, audit };
}

export const requirementDocumentService = {
  async fetchRequirementDocuments(): Promise<RequirementDocument[]> {
    try {
      if (!isSupabaseConfigured()) return [];

      const { data, error } = await supabase
        .from('requirement_documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) return [];

      return data.map((d: any) => ({
        id: d.id,
        documentNumber: d.document_number,
        documentType: d.document_type || 'BRD',
        projectId: d.project_id,
        title: d.title,
        version: d.version || 'v1.0',
        versionNumber: Number(d.version_number) || 1,
        owner: d.owner,
        author: d.author,
        status: d.status,
        summary: d.summary || '',
        fileUrl: d.file_url,
        createdAt: d.created_at,
        submittedAt: d.submitted_at,
        approvedAt: d.approved_at,
        rejectedAt: d.rejected_at
      }));
    } catch {
      return [];
    }
  },

  async persistDocument(doc: RequirementDocument): Promise<void> {
    try {
      if (!isSupabaseConfigured()) return;

      await supabase.from('requirement_documents').upsert({
        id: doc.id,
        document_number: doc.documentNumber,
        document_type: doc.documentType,
        project_id: doc.projectId,
        title: doc.title,
        version: doc.version,
        version_number: doc.versionNumber,
        owner: doc.owner,
        author: doc.author,
        status: doc.status,
        summary: doc.summary || null,
        file_url: doc.fileUrl || null,
        created_at: doc.createdAt,
        submitted_at: doc.submittedAt || null,
        approved_at: doc.approvedAt || null,
        rejected_at: doc.rejectedAt || null
      }, { onConflict: 'id' });
    } catch (e) {
      console.warn('Error persisting requirement document:', e);
    }
  }
};
