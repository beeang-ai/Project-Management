export type UserRole = 'admin' | 'project_manager' | 'member' | 'stakeholder';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'SUSPENDED';

export interface User {
  id: string;
  name: string;
  displayName?: string;
  email: string;
  employeeCode?: string;
  avatar: string;
  role: UserRole;
  status?: UserStatus;
  department: string;
  jobTitle: string;
  position?: string;
  timezone?: string;
  notificationEnabled?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type HealthStatus = 'HEALTHY' | 'ATTENTION' | 'CRITICAL';

export interface ProjectMember {
  userId: string;
  role: string;
  joinedAt: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  targetDate: string;
  completedDate?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'DELAYED';
  weightPercentage: number;
}

export interface ProjectCategory {
  id: string;
  code: string;
  name: string;
  description?: string;
  status: 'ACTIVE' | 'INACTIVE';
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Project {
  id: string;
  code: string;
  name: string;
  description: string;
  category: string;
  status: 'active' | 'completed' | 'on_hold' | 'archived';
  startDate: string;
  targetEndDate: string;
  managerId: string;
  budget: number;
  spentBudget: number;
  members: ProjectMember[];
  milestones: Milestone[];
  health: HealthStatus;
  healthReason?: string;
}

export type TaskStatus = 
  | 'BACKLOG' 
  | 'TO_DO' 
  | 'IN_PROGRESS' 
  | 'BLOCKED' 
  | 'WAITING' 
  | 'DONE' 
  | 'CANCELLED';

export type TaskPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface DeadlineRisk {
  score: number; // 0 - 100
  level: RiskLevel;
  reasons: string[];
}

export interface TaskUpdate {
  id: string;
  date: string;
  progress: number;
  note: string;
  authorId: string;
  createdAt: string;
}

export interface TaskComment {
  id: string;
  authorId: string;
  text: string;
  createdAt: string;
}

export interface TaskAttachment {
  id: string;
  name: string;
  size: string;
  type: string;
  url: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface Task {
  id: string;
  taskCode: string;
  title: string;
  description: string;
  projectId: string;
  milestoneId?: string;
  assigneeId: string;
  assigneeIds?: string[];
  reviewerId?: string;
  createdById: string;
  priority: TaskPriority;
  status: TaskStatus;
  startDate: string;
  dueDate: string;
  dueTime?: string;
  completedDate?: string;
  estimatedHours: number;
  actualHours: number;
  progress: number; // 0-100
  parentTaskId?: string;
  dependencyTaskIds: string[];
  blockedReason?: string; // Required when BLOCKED
  waitingFor?: string; // Required when WAITING
  sourceMeetingId?: string;
  sourceMeetingTitle?: string;
  sourceActionItemId?: string;
  isArchived?: boolean;
  archivedAt?: string;
  dailyUpdates: TaskUpdate[];
  comments: TaskComment[];
  attachments: TaskAttachment[];
  riskScore: DeadlineRisk;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingActionItem {
  id: string;
  title: string;
  assigneeId: string;
  dueDate: string;
  priority: TaskPriority;
  convertedToTaskId?: string;
  isConverted: boolean;
  notes?: string;
}

export type MeetingSource = 'INTERNAL' | 'MICROSOFT_TEAMS' | 'TEAMS_LINKED';
export type MeetingSyncStatus = 'SYNCED' | 'SYNCING' | 'PENDING' | 'ERROR' | 'INTERNAL_ONLY' | 'CONFLICT';

export interface MeetingParticipantInfo {
  userId?: string;
  email: string;
  displayName: string;
  responseStatus?: 'ACCEPTED' | 'DECLINED' | 'TENTATIVE' | 'NONE';
  isExternal: boolean;
}

export interface Meeting {
  id: string;
  title: string;
  projectId: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  meetLink?: string;
  organizerId: string;
  participantIds: string[];
  participantsDetail?: MeetingParticipantInfo[];
  agenda: string;
  discussionNotes: string;
  decisions: string[];
  actionItems: MeetingActionItem[];
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  source: MeetingSource;
  meetingType?: 'INTERNAL' | 'TEAMS';
  externalProvider?: 'MICROSOFT_TEAMS';
  externalMeetingId?: string;
  externalEventId?: string;
  externalJoinUrl?: string;
  externalCreatedAt?: string;
  externalUpdatedAt?: string;
  syncStatus?: MeetingSyncStatus;
  lastSyncedAt?: string;
  syncError?: string;
  timezone?: string;
  isRecurring?: boolean;
  recurrencePattern?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface TeamsIntegrationConfig {
  id?: string;
  userId: string;
  status: 'CONNECTED' | 'DISCONNECTED';
  accountEmail: string;
  accountDisplayName?: string;
  tenantId: string;
  lastSyncAt: string | null;
  lastSyncStatus: 'SUCCESS' | 'FAILED' | 'PENDING' | 'IDLE';
  lastSyncError?: string;
  syncMode: 'AUTOMATIC' | 'MANUAL';
  importTeamsMeetings: boolean;
  importOutlookCalendar: boolean;
  syncMeetingUpdates: boolean;
  syncCancellations: boolean;
  syncParticipants: boolean;
  defaultMeetingSource: 'MICROSOFT_TEAMS' | 'INTERNAL';
  clientId?: string;
  tenantMasked?: string;
}

export interface TeamsSyncLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: 'AUTOMATIC_SYNC' | 'MANUAL_SYNC' | 'WEBHOOK_EVENT' | 'CREATE_MEETING' | 'UPDATE_MEETING' | 'CANCEL_MEETING';
  createdCount: number;
  updatedCount: number;
  cancelledCount: number;
  failedCount: number;
  durationMs: number;
  status: 'SUCCESS' | 'WARNING' | 'FAILED';
  message?: string;
}

export interface GraphSubscription {
  id: string;
  userId: string;
  provider: 'MICROSOFT_TEAMS';
  resource: string;
  subscriptionId: string;
  expirationAt: string;
  status: 'ACTIVE' | 'EXPIRED' | 'RENEWAL_FAILED';
  lastRenewedAt: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DailyCheckIn {
  id: string;
  userId: string;
  date: string;
  selectedTaskIds: string[];
  checkInTime: string;
  plannedHours: number;
  focusNote?: string;
}

export interface IncompleteReasonItem {
  taskId: string;
  taskTitle: string;
  reason: 'Waiting' | 'Blocked' | 'Not Started' | 'Scope Creep' | 'Other';
  notes: string;
}

export interface DailyCheckOut {
  id: string;
  userId: string;
  date: string;
  checkOutTime: string;
  completedTaskCount: number;
  inProgressCount: number;
  overdueCount: number;
  incompleteReasons: IncompleteReasonItem[];
  reflectionNotes: string;
}

export type NotificationCategory = 
  | 'TASK' 
  | 'DEADLINE' 
  | 'OVERDUE' 
  | 'MEETING' 
  | 'PROJECT' 
  | 'MENTION' 
  | 'SYSTEM' 
  | 'ESCALATION';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  level: 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS';
  isRead: boolean;
  createdAt: string;
  escalationDay?: number;
  relatedTaskId?: string;
  relatedProjectId?: string;
  relatedMeetingId?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  actionType: 'STATUS_CHANGE' | 'PROGRESS_UPDATE' | 'OVERDUE_DETECTION' | 'TASK_CREATED' | 'MEETING_CONVERT' | 'DAILY_CHECKIN' | 'DAILY_CHECKOUT' | 'ESCALATION' | 'MEMBER_ADDED' | 'SERVICE_REQUEST_ACTION' | 'DELIVERABLE_ACTION' | 'CHANGE_REQUEST_ACTION' | 'DOCUMENT_ACTION';
  targetType: 'TASK' | 'PROJECT' | 'MEETING' | 'CHECKIN' | 'SERVICE_REQUEST' | 'DELIVERABLE' | 'CHANGE_REQUEST' | 'DOCUMENT';
  targetId: string;
  targetName: string;
  details: string;
  previousValue?: string;
  newValue?: string;
}

// ==============================================================================
// 1. SERVICE REQUEST DATA MODEL & LIFECYCLE
// ==============================================================================

export type ServiceRequestStatus = 
  | 'NEW' 
  | 'ASSIGNED' 
  | 'IN_PROGRESS' 
  | 'WAITING_USER' 
  | 'WAITING_VENDOR' 
  | 'RESOLVED' 
  | 'CLOSED' 
  | 'CANCELLED';

export type ServiceRequestPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type ServiceRequestSeverity = 'CRITICAL' | 'MAJOR' | 'MODERATE' | 'MINOR';
export type SLAStatus = 'ACHIEVED' | 'BREACHED' | 'IN_PROGRESS' | 'WARNING';

export interface ServiceRequest {
  id: string;
  requestNumber: string;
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
  createdAt: string;
  acknowledgedAt?: string;
  assignedAt?: string;
  inProgressAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  dueAt: string;
  status: ServiceRequestStatus;
  resolution?: string;
  rootCause?: string;
  slaTargetHours: number;
  slaStatus: SLAStatus;
}

// ==============================================================================
// 2. PROJECT DELIVERABLE DATA MODEL
// ==============================================================================

export type DeliverableStatus = 
  | 'PLANNED' 
  | 'IN_PROGRESS' 
  | 'SUBMITTED' 
  | 'UNDER_REVIEW' 
  | 'ACCEPTED' 
  | 'REJECTED' 
  | 'CANCELLED' 
  | 'OVERDUE';

export type DeliverableQualityStatus = 'PASSED' | 'FAILED' | 'PENDING' | 'WAIVED';
export type AcceptanceStatus = 'ACCEPTED' | 'REJECTED' | 'PENDING';

export interface Deliverable {
  id: string;
  projectId: string;
  deliverableCode: string;
  deliverableName: string;
  description: string;
  owner: string;
  plannedDate: string;
  baselineDate: string;
  actualDate?: string;
  status: DeliverableStatus;
  qualityStatus: DeliverableQualityStatus;
  acceptanceStatus: AcceptanceStatus;
  acceptedBy?: string;
  acceptedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ==============================================================================
// 3. CHANGE REQUEST DATA MODEL
// ==============================================================================

export type ChangeRequestStatus = 
  | 'DRAFT' 
  | 'SUBMITTED' 
  | 'UNDER_REVIEW' 
  | 'APPROVED' 
  | 'REJECTED' 
  | 'SCHEDULED' 
  | 'IMPLEMENTED' 
  | 'CLOSED' 
  | 'CANCELLED';

export interface ChangeRequest {
  id: string;
  crNumber: string;
  projectId: string;
  title: string;
  description: string;
  requester: string;
  requestDate: string;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  reason: string;
  businessImpact: string;
  technicalImpact: string;
  costImpact: number;
  timelineImpactDays: number;
  requestedBy: string;
  assignedTo?: string;
  assigneeIds?: string[];
  reviewedBy?: string;
  approvedBy?: string;
  approvedAt?: string;
  implementedAt?: string;
  closedAt?: string;
  status: ChangeRequestStatus;
  createdAt: string;
  updatedAt: string;
}

// ==============================================================================
// 4. REQUIREMENT DOCUMENT & VERSIONING
// ==============================================================================

export type RequirementDocType = 'BRD' | 'FSD' | 'TSD' | 'SRS' | 'SOW' | 'USER_STORY';

export type RequirementDocStatus = 
  | 'DRAFT' 
  | 'SUBMITTED' 
  | 'UNDER_REVIEW' 
  | 'REVISION_REQUIRED' 
  | 'APPROVED' 
  | 'REJECTED' 
  | 'CANCELLED';

export interface RequirementDocument {
  id: string;
  documentNumber: string;
  documentType: RequirementDocType;
  projectId: string;
  title: string;
  version: string;       // e.g. 'v1.0', 'v2.0'
  versionNumber: number; // 1, 2, 3 (immutable version rows)
  owner: string;
  author: string;
  createdAt: string;
  submittedAt?: string;
  reviewStartedAt?: string;
  reviewCompletedAt?: string;
  approvedAt?: string;
  rejectedAt?: string;
  effectiveDate?: string;
  status: RequirementDocStatus;
  summary?: string;
  fileUrl?: string;
}

// ==============================================================================
// 5. DOCUMENT APPROVAL WORKFLOW & HISTORY
// ==============================================================================

export type ApprovalStepStatus = 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'SKIPPED';

export interface DocumentApprovalHistory {
  id: string;
  documentId: string;
  approverId: string;
  approverName: string;
  approverRole: string;
  approvalLevel: number;
  assignedAt: string;
  startedAt?: string;
  approvedAt?: string;
  rejectedAt?: string;
  status: ApprovalStepStatus;
  comment?: string;
}

// ==============================================================================
// 6. GENERIC STATUS HISTORY & EVENT LOG
// ==============================================================================

export type EntityType = 
  | 'PROJECT' 
  | 'TASK' 
  | 'SERVICE_REQUEST' 
  | 'DELIVERABLE' 
  | 'CHANGE_REQUEST' 
  | 'REQUIREMENT_DOCUMENT' 
  | 'DOCUMENT_APPROVAL' 
  | 'MEETING' 
  | 'CHECKIN';

export interface GenericStatusHistory {
  id: string;
  entityType: EntityType;
  entityId: string;
  entityCode: string;
  action: string;
  oldStatus?: string;
  newStatus: string;
  performedBy: string;
  performedByName: string;
  performedAt: string;
  comment?: string;
  metadata?: Record<string, any>;
}

// ==============================================================================
// 7. KPI CONFIGURATION & BUSINESS HOURS
// ==============================================================================

export type KPIDirection = 'HIGHER_IS_BETTER' | 'LOWER_IS_BETTER' | 'EQUAL_IS_BETTER';

export type KPIMeasurementType = 
  | 'Percentage' 
  | 'Number' 
  | 'Count' 
  | 'Duration' 
  | 'Average' 
  | 'Ratio' 
  | 'Score' 
  | 'Currency' 
  | 'Date' 
  | 'Boolean';

export type KPIComparisonOperator = '>=' | '>' | '=' | '<=' | '<' | '!=' | 'BETWEEN';

export type KPICalculationMethod = 
  | 'Average' 
  | 'Sum' 
  | 'Count' 
  | 'Percentage' 
  | 'Ratio' 
  | 'Duration' 
  | 'Distinct Count' 
  | 'Weighted Average' 
  | 'Custom Formula';

export type KPISourceModule = 
  | 'Project' 
  | 'Task' 
  | 'Service Request' 
  | 'Deliverable' 
  | 'Change Request' 
  | 'Requirement' 
  | 'Document' 
  | 'Meeting' 
  | 'Approval' 
  | 'Activity Log';

export type KPIMeasurementPeriod = 'Daily' | 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly' | 'Custom';

export type KPIStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export type KPIResultStatus = 'GOOD' | 'WARNING' | 'CRITICAL';

export interface WorkingCalendarConfig {
  workingDays: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday')[];
  workingHoursStart: string; // '08:00'
  workingHoursEnd: string;   // '17:00'
  timezone: string;          // 'Asia/Jakarta'
  holidays: string[];        // ['2026-01-01', '2026-08-17', ...]
}

export interface KPIFilterScope {
  projectId?: string;
  projectCategory?: string;
  department?: string;
  team?: string;
  memberId?: string;
  priority?: string;
  status?: string;
}

export interface KPIConfiguration {
  id: string;
  kpiCode: string; // Unique uppercase identifier e.g. SR-001, DOC-001
  kpiKey?: string; // Legacy key compatibility
  kpiName: string;
  description: string;
  category: string; // e.g. 'Service Request', 'Project', 'Document', 'Deliverable'
  subCategory?: string;
  owner?: string;
  
  // Measurement
  measurementType: KPIMeasurementType;
  unit: string; // '%', 'Hours', 'Business Hours', 'Days', 'Business Days', 'Number', 'Count', 'IDR', 'USD', 'Point'
  direction: KPIDirection;
  calculationMethod: KPICalculationMethod;

  // Target & Thresholds
  targetOperator: KPIComparisonOperator;
  targetValue: number;
  targetValueSecondary?: number; // for BETWEEN
  warningOperator: KPIComparisonOperator;
  warningValue: number;
  criticalOperator: KPIComparisonOperator;
  criticalValue: number;

  // Time & Working Calendar
  measurementPeriod: KPIMeasurementPeriod;
  workingCalendarType?: 'Calendar Default' | '24/7' | 'Business Days' | 'Custom';
  workingCalendar: WorkingCalendarConfig;
  workingHoursStart?: string;
  workingHoursEnd?: string;

  // Data Source & Events
  sourceModule: KPISourceModule;
  sourceEntity?: string;
  sourceField?: string;
  startField?: string;
  endField?: string;
  calculationField?: string;
  customFormulaSnippet?: string;

  // Filter Scope
  filterScope?: KPIFilterScope;

  // Display & Visibility
  decimalPlaces: number; // 0, 1, 2, 3
  displayFormat: 'Number' | 'Percentage' | 'Duration' | 'Currency' | 'Date';
  dashboardVisibility: boolean;
  reportVisibility: boolean;

  // Metadata & Versioning
  status: KPIStatus;
  version: number;
  createdBy?: string;
  createdByName?: string;
  createdAt: string;
  updatedBy?: string;
  updatedByName?: string;
  updatedAt: string;

  // Optional legacy fields for backward compatibility
  slaHours?: number;
  warningThresholdPercent?: number;
  criticalThresholdPercent?: number;
  targetUnit?: string;
}

export interface KPIAuditLog {
  id: string;
  kpiId: string;
  kpiCode: string;
  kpiName: string;
  action: 'CREATE' | 'UPDATE' | 'ACTIVATE' | 'DEACTIVATE' | 'ARCHIVE' | 'DELETE' | 'DUPLICATE';
  version: number;
  changedSummary: string;
  details?: Array<{
    field: string;
    oldValue: any;
    newValue: any;
  }>;
  performedBy: string;
  performedByName: string;
  performedAt: string;
}

export interface KPIResultRecord {
  id: string;
  kpiConfigurationId: string;
  kpiCode: string;
  kpiVersion: number;
  periodStart: string;
  periodEnd: string;
  scope?: Record<string, any>;
  actualValue: number;
  targetValue: number;
  warningValue: number;
  criticalValue: number;
  resultStatus: KPIResultStatus;
  calculatedAt: string;
}

// ==============================================================================
// 8. KPI AUDITABILITY & CALCULATION BREAKDOWN
// ==============================================================================

export interface CalculationStep {
  stepNumber: number;
  title: string;
  description: string;
  formulaSnippet?: string;
  inputValues: Record<string, any>;
  resultValue: string | number;
}

export interface EntityTimestampAudit {
  id: string;
  code: string;
  title: string;
  timestamps: {
    createdAt?: string;
    submittedAt?: string;
    reviewStartedAt?: string;
    approvedAt?: string;
    closedAt?: string;
    [key: string]: string | undefined;
  };
  durationElapsed: string;
  businessHoursElapsed?: string;
  slaTarget?: string;
  slaCompliance: 'MET' | 'BREACHED' | 'IN_PROGRESS';
}

export interface KPICalculationAudit {
  metricKey: string;
  metricName: string;
  category: string;
  calculatedValue: number;
  displayValue: string;
  targetValue: number;
  targetDisplay: string;
  unit: string;
  status: 'ACHIEVED' | 'ON_TRACK' | 'WARNING' | 'CRITICAL';
  formulaExplanation: string;
  steps: CalculationStep[];
  rawEntitySample: EntityTimestampAudit[];
  dataQualityNotes: string[];
  calculatedAt: string;
}

// ==============================================================================
// 9. AI PROJECT ACCOMPLISHMENT & INSIGHTS
// ==============================================================================

export interface ProjectAccomplishmentMetrics {
  projectId: string;
  projectCode: string;
  projectName: string;
  plannedTasks: number;
  completedTasks: number;
  taskCompletionRate: number;
  overdueTasks: number;
  overdueTaskRate: number;
  plannedMilestones: number;
  completedMilestones: number;
  milestoneCompletionRate: number;
  plannedDeliverables: number;
  completedDeliverables: number;
  deliverableCompletionRate: number;
  openCRCount: number;
  approvedCRCount: number;
  openRequirements: number;
  approvedRequirements: number;
  accomplishmentScore: number; // 0 - 100 calculated deterministically
  scoreStatus: 'EXCELLENT' | 'GOOD' | 'AT_RISK' | 'CRITICAL';
  scoreFactors: {
    taskFactor: number;
    milestoneFactor: number;
    deliverableFactor: number;
    crPenalty: number;
    overduePenalty: number;
  };
  aiExplanations: string[];
}

export interface AIOperationalInsight {
  id: string;
  type: 'DELAY_RISK' | 'APPROVAL_BOTTLENECK' | 'WORKLOAD_IMBALANCE' | 'RECURRING_SR' | 'CR_TIMELINE_IMPACT';
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  description: string;
  impactedEntity: string;
  evidence: string[];
  recommendation: string;
}

// ==============================================================================
// 10. COMPLETE DATA RESET & TEAMS IMPORT TYPES
// ==============================================================================

export interface DataResetSummary {
  success: boolean;
  message: string;
  masterRecordsDeleted: number;
  transactionRecordsDeleted: number;
  historyRecordsDeleted: number;
  integrationRecordsDeleted: number;
  remainingBusinessData: number;
  executedAt: string;
}

export type TeamsImportPeriod = 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'NEXT_7_DAYS' | 'NEXT_30_DAYS' | 'CUSTOM';

export interface TeamsImportPreviewItem {
  id: string;
  subject: string;
  bodyPreview?: string;
  startTime: string;
  endTime: string;
  organizerName?: string;
  organizerEmail?: string;
  joinUrl?: string;
  attendeesCount: number;
  attendees: Array<{ name?: string; email?: string }>;
  isOnlineMeeting: boolean;
  isCancelled: boolean;
  isAlreadyImported: boolean;
  existingMeetingId?: string;
  syncAction: 'NEW' | 'UPDATE' | 'CANCEL' | 'SKIP';
}

export interface TeamsImportPreviewResult {
  success: boolean;
  message: string;
  accountEmail: string;
  periodLabel: string;
  startDate: string;
  endDate: string;
  totalEventsFound: number;
  teamsMeetingsFound: number;
  alreadyImportedCount: number;
  newMeetingsCount: number;
  cancelledCount: number;
  meetings: TeamsImportPreviewItem[];
  errorCategory?: 'DISCONNECTED' | 'AUTH_FAILED' | 'PERMISSION_DENIED' | 'NETWORK_ERROR' | 'EMPTY_RESULT';
}


