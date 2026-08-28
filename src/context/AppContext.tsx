import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { 
  User, UserRole, Project, Task, Meeting, DailyCheckIn, DailyCheckOut, 
  AppNotification, AuditLog, TaskStatus, MeetingActionItem, ProjectMember, ProjectCategory,
  TeamsIntegrationConfig, TeamsSyncLog, MeetingSource,
  ServiceRequest, ServiceRequestStatus, ServiceRequestPriority, ServiceRequestSeverity,
  Deliverable, DeliverableStatus, DeliverableQualityStatus,
  ChangeRequest, ChangeRequestStatus,
  RequirementDocument, RequirementDocStatus, RequirementDocType,
  DocumentApprovalHistory,
  GenericStatusHistory,
  KPIConfiguration,
  KPIAuditLog,
  KPIResultRecord,
  TeamsImportPreviewItem,
  DataResetSummary
} from '../types';
import { 
  INITIAL_USERS, INITIAL_PROJECTS, INITIAL_TASKS, INITIAL_MEETINGS, 
  INITIAL_CHECKINS, INITIAL_CHECKOUTS, INITIAL_AUDIT_LOGS, INITIAL_CATEGORIES,
  INITIAL_SERVICE_REQUESTS, INITIAL_DELIVERABLES, INITIAL_CHANGE_REQUESTS,
  INITIAL_REQUIREMENT_DOCUMENTS, INITIAL_APPROVAL_HISTORIES, INITIAL_GENERIC_STATUS_HISTORIES
} from '../data/initialData';
import { calculateTaskRisk } from '../services/riskEngine';
import { evaluateProjectHealth } from '../services/projectHealthEngine';
import { generateSystemNotifications } from '../services/notificationEngine';
import { serviceRequestService, createServiceRequestRecord, updateServiceRequestStatus as updateSRService } from '../services/serviceRequestService';
import { deliverableService, createDeliverableRecord, updateDeliverableDecision as updateDelivService } from '../services/deliverableService';
import { changeRequestService, createChangeRequestRecord, updateChangeRequestStatus as updateCRService } from '../services/changeRequestService';
import { requirementDocumentService, createRequirementDocumentRecord, submitDocumentForApproval as submitDocService, processApproverDecision as processDocService } from '../services/requirementDocumentService';
import { kpiConfigService, INITIAL_KPI_CONFIGURATIONS, INITIAL_KPI_AUDIT_LOGS, generateNextKPICode, DEFAULT_WORKING_CALENDAR } from '../services/kpiConfigService';

// Supabase Services
import { supabase, isSupabaseConfigured, testSupabaseConnection, ConnectionTestResult, SUPABASE_URL } from '../lib/supabase';
import { authService, AuthSessionResult } from '../services/authService';
import { memberService, MemberRecord } from '../services/memberService';
import { projectService } from '../services/projectService';
import { categoryService } from '../services/categoryService';
import { taskService } from '../services/taskService';
import { meetingService } from '../services/meetingService';
import { dailyActivityService } from '../services/dailyActivityService';
import { notificationService } from '../services/notificationService';
import { configurationService, SystemConfig, DEFAULT_SYSTEM_CONFIG } from '../services/configurationService';
import { dataResetService, TableRecordCount } from '../services/dataResetService';
import { teamsSyncService, TeamsTestResult, SyncSummaryResult } from '../services/teamsSyncService';

export type AuthStatus = 'AUTH_LOADING' | 'AUTHENTICATED' | 'UNAUTHENTICATED';

interface AppContextType {
  currentUser: User;
  users: User[];
  setCurrentUser: (user: User) => void;
  categories: ProjectCategory[];
  projects: Project[];
  tasks: Task[];
  meetings: Meeting[];
  notifications: AppNotification[];
  checkIns: DailyCheckIn[];
  checkOuts: DailyCheckOut[];
  auditLogs: AuditLog[];
  todayCheckIn?: DailyCheckIn;
  todayCheckOut?: DailyCheckOut;
  systemConfig: SystemConfig;

  // Auth & Master User state
  isAuthenticated: boolean;
  authStatus: AuthStatus;
  isSigningOut: boolean;
  signOutError: string | null;
  isPasswordRecovery: boolean;
  setIsPasswordRecovery: (value: boolean) => void;
  signIn: (email: string, password: string) => Promise<AuthSessionResult>;
  signUp: (email: string, password: string, fullName: string, options?: any) => Promise<AuthSessionResult>;
  signOut: (force?: boolean) => Promise<boolean>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  updateUserPassword: (password: string) => Promise<{ success: boolean; error: string | null }>;
  updateProfile: (userId: string, updates: Partial<User>) => Promise<{ success: boolean; error: string | null }>;
  createMember: (memberData: Partial<MemberRecord>) => Promise<MemberRecord>;
  updateMember: (memberId: string, updates: Partial<MemberRecord>) => Promise<void>;
  deleteMember: (memberId: string) => Promise<{ success: boolean; message?: string }>;
  changeMemberRole: (memberId: string, newRole: UserRole) => Promise<{ success: boolean; message?: string }>;
  deactivateMember: (memberId: string) => Promise<{ success: boolean; message?: string }>;
  reactivateMember: (memberId: string) => Promise<void>;

  // KPI Raw Data Entities
  serviceRequests: ServiceRequest[];
  deliverables: Deliverable[];
  changeRequests: ChangeRequest[];
  requirementDocuments: RequirementDocument[];
  documentApprovalHistories: DocumentApprovalHistory[];
  genericStatusHistories: GenericStatusHistory[];
  kpiConfigurations: KPIConfiguration[];
  kpiAuditLogs: KPIAuditLog[];
  kpiResults: KPIResultRecord[];

  // KPI Operational Actions
  createServiceRequest: (data: {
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
  }) => Promise<ServiceRequest>;
  updateServiceRequestStatus: (
    srId: string, 
    newStatus: ServiceRequestStatus, 
    resolutionNote?: string, 
    rootCause?: string
  ) => Promise<void>;

  createDeliverable: (data: {
    projectId: string;
    deliverableName: string;
    description: string;
    owner: string;
    plannedDate: string;
    baselineDate?: string;
  }) => Promise<Deliverable>;
  updateDeliverableDecision: (
    deliverableId: string,
    decision: 'ACCEPTED' | 'REJECTED' | 'SUBMITTED',
    qualityStatus?: DeliverableQualityStatus,
    comment?: string
  ) => Promise<void>;

  createChangeRequest: (data: {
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
  }) => Promise<ChangeRequest>;
  updateChangeRequestStatus: (
    crId: string,
    newStatus: ChangeRequestStatus,
    comment?: string
  ) => Promise<void>;
  deleteChangeRequest: (crId: string) => Promise<boolean>;

  createRequirementDocument: (data: {
    projectId: string;
    documentType: RequirementDocType;
    title: string;
    owner: string;
    author: string;
    summary?: string;
    fileUrl?: string;
    documentNumber?: string;
    versionNumber?: number;
  }) => Promise<RequirementDocument>;
  submitDocumentForApproval: (
    documentId: string,
    approvers: Array<{ id: string; name: string; role: string; level: number }>
  ) => Promise<void>;
  processApproverDecision: (
    documentId: string,
    stepId: string,
    decision: 'APPROVED' | 'REJECTED' | 'REVISION_REQUIRED',
    comment: string
  ) => Promise<void>;

  // KPI Master Data Actions
  createKPIConfiguration: (configData: Partial<KPIConfiguration>) => Promise<{ success: boolean; config?: KPIConfiguration; message?: string }>;
  updateKPIConfiguration: (idOrKey: string, updates: Partial<KPIConfiguration>, changeSummary?: string) => Promise<{ success: boolean; message?: string }>;
  deleteKPIConfiguration: (id: string) => Promise<{ success: boolean; message?: string; archived?: boolean }>;
  duplicateKPIConfiguration: (id: string) => Promise<{ success: boolean; config?: KPIConfiguration; message?: string }>;
  toggleKPIStatus: (id: string) => Promise<void>;
  importKPIConfigurations: (newConfigs: KPIConfiguration[]) => Promise<{ success: boolean; importedCount: number; message: string }>;
  
  // Microsoft Teams Synchronization (New Master Prompt)
  teamsConfig: TeamsIntegrationConfig;
  teamsSyncLogs: TeamsSyncLog[];
  connectTeams: (email?: string) => Promise<void>;
  disconnectTeams: () => Promise<void>;
  updateTeamsConfig: (updates: Partial<TeamsIntegrationConfig>) => Promise<void>;
  syncTeamsMeetings: (selectedPreviewItems?: TeamsImportPreviewItem[]) => Promise<SyncSummaryResult>;
  testTeamsConnection: () => Promise<TeamsTestResult>;
  linkMeetingToTeams: (meetingId: string) => Promise<void>;

  // Supabase Status & Sync
  isSupabaseActive: boolean;
  isSyncing: boolean;
  lastSyncedAt: Date | null;
  syncError: string | null;
  connectionStatus: 'CONNECTED' | 'SLOW' | 'DISCONNECTED';
  connectionLatency: number;
  syncAllData: () => Promise<void>;
  testConnection: (customUrl?: string, customKey?: string) => Promise<ConnectionTestResult>;
  saveSupabaseRuntimeConfig: (url: string, key: string) => Promise<boolean>;

  // Master Project Category Actions
  createCategory: (catData: Partial<ProjectCategory>) => Promise<{ success: boolean; category?: ProjectCategory; message?: string }>;
  updateCategory: (catId: string, updates: Partial<ProjectCategory>) => Promise<{ success: boolean; message?: string }>;
  deleteCategory: (catId: string) => Promise<{ success: boolean; message?: string; relatedProjectCount?: number }>;
  toggleCategoryStatus: (catId: string) => Promise<void>;

  // Project Actions & Member Management (10B)
  createProject: (projectData: Partial<Project>) => Promise<Project>;
  updateProject: (projectId: string, updates: Partial<Project>) => Promise<void>;
  archiveProject: (projectId: string) => Promise<{ success: boolean; message?: string }>;
  addProjectMember: (projectId: string, userId: string, role: string) => Promise<void>;
  removeProjectMember: (projectId: string, userId: string) => Promise<{ success: boolean; message?: string; activeTaskCount?: number }>;

  // Task Actions & Historical Archive (10C)
  createTask: (taskData: Partial<Task>) => Promise<Task>;
  updateTask: (taskId: string, updates: Partial<Task>) => Promise<void>;
  archiveTask: (taskId: string) => Promise<void>;
  restoreTask: (taskId: string) => Promise<void>;
  changeTaskStatus: (taskId: string, status: TaskStatus, reasonOrWaitingFor?: string) => Promise<{ success: boolean; message?: string }>;
  addTaskDailyUpdate: (taskId: string, progress: number, note: string) => Promise<void>;
  addTaskComment: (taskId: string, text: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;

  // Meeting Actions & Participant Management (10D)
  createMeeting: (meetingData: Partial<Meeting>) => Promise<Meeting>;
  updateMeeting: (meetingId: string, updates: Partial<Meeting>) => Promise<void>;
  addMeetingParticipant: (meetingId: string, userId: string, addToProjectIfMissing?: boolean) => Promise<{ success: boolean; message?: string }>;
  removeMeetingParticipant: (meetingId: string, userId: string) => Promise<{ success: boolean; message?: string; hasActionItems?: boolean }>;
  convertActionItemToTask: (meetingId: string, actionItemId: string) => Promise<Task | null>;

  // CheckIn/CheckOut & Notification
  submitCheckIn: (selectedTaskIds: string[], plannedHours: number, focusNote?: string) => Promise<void>;
  submitCheckOut: (incompleteReasons: { taskId: string; taskTitle: string; reason: 'Waiting' | 'Blocked' | 'Not Started' | 'Scope Creep' | 'Other'; notes: string }[], reflectionNotes: string) => Promise<void>;
  markNotificationAsRead: (notificationId: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  updateSystemConfig: (newConfig: Partial<SystemConfig>) => Promise<void>;

  // Reset & Data Initialization (10A)
  resetDatabaseData: (option: 'DELETE_ALL' | 'RESET_SAMPLE') => Promise<{ success: boolean; message: string; summary?: DataResetSummary }>;
  resetToDefaultData: () => void;
  getTableCounts: () => Promise<TableRecordCount>;
  recomputeAllHealthAndRisks: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  USERS: 'beeang_users_v2',
  CATEGORIES: 'beeang_categories_v2',
  CURRENT_USER_ID: 'beeang_cur_user_v2',
  PROJECTS: 'beeang_projects_v2',
  TASKS: 'beeang_tasks_v2',
  MEETINGS: 'beeang_meetings_v2',
  NOTIFICATIONS: 'beeang_notifications_v2',
  CHECKINS: 'beeang_checkins_v2',
  CHECKOUTS: 'beeang_checkouts_v2',
  AUDIT_LOGS: 'beeang_audit_logs_v2',
  SYSTEM_CONFIG: 'beeang_system_config_v2',
  SERVICE_REQUESTS: 'beeang_service_requests_v2',
  DELIVERABLES: 'beeang_deliverables_v2',
  CHANGE_REQUESTS: 'beeang_change_requests_v2',
  REQUIREMENT_DOCUMENTS: 'beeang_requirement_documents_v2',
  APPROVAL_HISTORIES: 'beeang_approval_histories_v2',
  GENERIC_STATUS_HISTORIES: 'beeang_generic_status_histories_v2',
  KPI_CONFIGURATIONS: 'beeang_kpi_configurations_v3',
  KPI_AUDIT_LOGS: 'beeang_kpi_audit_logs_v1',
  KPI_RESULTS: 'beeang_kpi_results_v1',
};

export const DEFAULT_FALLBACK_USER: User = {
  id: 'user-ang',
  name: 'Ang Sukarno',
  email: 'ang.sukarno@modena.com',
  role: 'admin',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
  department: 'Digital Transformation',
  jobTitle: 'Head of Digital & Architecture'
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const syncEpochRef = React.useRef<number>(0);

  // Initial state is ALWAYS empty - Database (Supabase) is the single source of truth
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID) || 'user-ang';
  });
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [checkIns, setCheckIns] = useState<DailyCheckIn[]>([]);
  const [checkOuts, setCheckOuts] = useState<DailyCheckOut[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(DEFAULT_SYSTEM_CONFIG);

  // Raw Data Entities State
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [requirementDocuments, setRequirementDocuments] = useState<RequirementDocument[]>([]);
  const [documentApprovalHistories, setDocumentApprovalHistories] = useState<DocumentApprovalHistory[]>([]);
  const [genericStatusHistories, setGenericStatusHistories] = useState<GenericStatusHistory[]>([]);
  const [kpiConfigurations, setKPIConfigurations] = useState<KPIConfiguration[]>([]);
  const [kpiAuditLogs, setKPIAuditLogs] = useState<KPIAuditLog[]>([]);
  const [kpiResults, setKPIResults] = useState<KPIResultRecord[]>([]);

  // Microsoft Teams Sync State
  const [teamsConfig, setTeamsConfig] = useState<TeamsIntegrationConfig>({
    userId: 'user-ang',
    status: 'CONNECTED',
    accountEmail: 'ang.sukarno@modena.com',
    accountDisplayName: 'Ang Sukarno (MODENA)',
    tenantId: '72f988bf-86f1-41af-91ab-2d7cd011db47',
    tenantMasked: '72f9****-****-****-****-2d7cd011db47',
    lastSyncAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    lastSyncStatus: 'SUCCESS',
    syncMode: 'AUTOMATIC',
    importTeamsMeetings: true,
    importOutlookCalendar: true,
    syncMeetingUpdates: true,
    syncCancellations: true,
    syncParticipants: true,
    defaultMeetingSource: 'MICROSOFT_TEAMS',
  });

  const [teamsSyncLogs, setTeamsSyncLogs] = useState<TeamsSyncLog[]>([]);

  // Sync state
  const [isSyncing, setIsSyncing] = useState<boolean>(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'CONNECTED' | 'SLOW' | 'DISCONNECTED'>('DISCONNECTED');
  const [connectionLatency, setConnectionLatency] = useState<number>(0);

  const currentUser: User = users.find(u => u.id === currentUserId) || users[0] || DEFAULT_FALLBACK_USER;
  const isSupabaseActive = isSupabaseConfigured();

  // 1. Initial Load & Synchronization from Supabase (Single Source of Truth)
  const syncAllData = useCallback(async () => {
    const epoch = ++syncEpochRef.current;
    setIsSyncing(true);
    setSyncError(null);

    try {
      if (isSupabaseConfigured()) {
        const testResult = await testSupabaseConnection();
        if (epoch !== syncEpochRef.current) return;
        setConnectionLatency(testResult.latencyMs);
        if (testResult.success) {
          setConnectionStatus(testResult.latencyMs > 300 ? 'SLOW' : 'CONNECTED');
          
          // Parallel fetch from Supabase
          const [
            fetchedUsers, 
            fetchedCategories, 
            fetchedProjects, 
            fetchedTasks, 
            fetchedMeetings, 
            fetchedConfig, 
            fetchedTeamsConfig, 
            fetchedTeamsLogs, 
            fetchedCRs,
            fetchedSRs,
            fetchedDelivs,
            fetchedDocs,
            fetchedKPIConfigs,
            fetchedKPIResults,
            fetchedNotifs, 
            fetchedCheckIns, 
            fetchedCheckOuts
          ] = await Promise.all([
            authService.fetchProfiles(),
            categoryService.fetchCategories(),
            projectService.fetchProjects(),
            taskService.fetchTasks(),
            meetingService.fetchMeetings(),
            configurationService.fetchSystemConfig(),
            teamsSyncService.fetchIntegration(currentUserId),
            teamsSyncService.fetchSyncLogs(currentUserId),
            changeRequestService.fetchChangeRequests(),
            serviceRequestService.fetchServiceRequests(),
            deliverableService.fetchDeliverables(),
            requirementDocumentService.fetchRequirementDocuments(),
            kpiConfigService.fetchKPIConfigurations(),
            kpiConfigService.fetchKPIResults(),
            notificationService.fetchNotifications(currentUserId),
            dailyActivityService.fetchCheckIns(currentUserId),
            dailyActivityService.fetchCheckOuts(currentUserId),
          ]);

          if (epoch !== syncEpochRef.current) return;

          // Pure database mapping - never fallback to sample data
          setUsers(fetchedUsers);
          setCategories(fetchedCategories);
          setProjects(fetchedProjects);
          setTasks(fetchedTasks);
          setMeetings(fetchedMeetings);
          setChangeRequests(fetchedCRs.data || []);
          setServiceRequests(fetchedSRs);
          setDeliverables(fetchedDelivs);
          setRequirementDocuments(fetchedDocs);
          setKPIConfigurations(fetchedKPIConfigs);
          setKPIResults(fetchedKPIResults);
          setSystemConfig(fetchedConfig);
          setTeamsConfig(fetchedTeamsConfig);
          setTeamsSyncLogs(fetchedTeamsLogs);
          setNotifications(fetchedNotifs);
          setCheckIns(fetchedCheckIns);
          setCheckOuts(fetchedCheckOuts);
        } else {
          setConnectionStatus('DISCONNECTED');
          setSyncError(testResult.message);
        }
      } else {
        const loadedTeams = await teamsSyncService.fetchIntegration(currentUserId);
        const loadedLogs = await teamsSyncService.fetchSyncLogs(currentUserId);
        if (epoch !== syncEpochRef.current) return;
        setTeamsConfig(loadedTeams);
        setTeamsSyncLogs(loadedLogs);
      }
    } catch (err: any) {
      if (epoch !== syncEpochRef.current) return;
      console.error('Data synchronization failed:', err);
      setSyncError(err?.message || 'Sync failed');
    } finally {
      if (epoch === syncEpochRef.current) {
        setIsSyncing(false);
        setLastSyncedAt(new Date());
      }
    }
  }, [currentUserId]);

  useEffect(() => {
    syncAllData();
  }, [syncAllData]);

  // 2. Realtime Subscriptions (Supabase Realtime)
  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_categories' }, async () => {
        const updated = await categoryService.fetchCategories();
        setCategories(updated);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, async () => {
        const updated = await taskService.fetchTasks();
        setTasks(updated);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, async () => {
        const updated = await projectService.fetchProjects();
        setProjects(updated);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meetings' }, async () => {
        const updated = await meetingService.fetchMeetings();
        setMeetings(updated);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, async () => {
        const updated = await notificationService.fetchNotifications(currentUserId);
        setNotifications(updated);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId]);

  // Periodic Automatic Sync for Microsoft Teams (Every 15 mins)
  useEffect(() => {
    if (teamsConfig.status === 'CONNECTED' && teamsConfig.syncMode === 'AUTOMATIC') {
      const interval = setInterval(() => {
        teamsSyncService.syncMeetings(currentUserId, meetings, projects, users, 'NEXT_30_DAYS').then(res => {
          setMeetings(res.syncedMeetings);
        }).catch(err => console.warn('Background Teams sync notice:', err));
      }, 1000 * 60 * 15);

      return () => clearInterval(interval);
    }
  }, [teamsConfig.status, teamsConfig.syncMode, currentUserId, meetings, projects, users]);

  // Persistence to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MEETINGS, JSON.stringify(meetings));
  }, [meetings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CHECKINS, JSON.stringify(checkIns));
  }, [checkIns]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CHECKOUTS, JSON.stringify(checkOuts));
  }, [checkOuts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SYSTEM_CONFIG, JSON.stringify(systemConfig));
  }, [systemConfig]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SERVICE_REQUESTS, JSON.stringify(serviceRequests));
  }, [serviceRequests]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DELIVERABLES, JSON.stringify(deliverables));
  }, [deliverables]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CHANGE_REQUESTS, JSON.stringify(changeRequests));
  }, [changeRequests]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REQUIREMENT_DOCUMENTS, JSON.stringify(requirementDocuments));
  }, [requirementDocuments]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.APPROVAL_HISTORIES, JSON.stringify(documentApprovalHistories));
  }, [documentApprovalHistories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GENERIC_STATUS_HISTORIES, JSON.stringify(genericStatusHistories));
  }, [genericStatusHistories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.KPI_CONFIGURATIONS, JSON.stringify(kpiConfigurations));
  }, [kpiConfigurations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.KPI_AUDIT_LOGS, JSON.stringify(kpiAuditLogs));
  }, [kpiAuditLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.KPI_RESULTS, JSON.stringify(kpiResults));
  }, [kpiResults]);

  const addAuditLog = async (
    actionType: AuditLog['actionType'],
    targetType: AuditLog['targetType'],
    targetId: string,
    targetName: string,
    details: string,
    previousValue?: string,
    newValue?: string
  ) => {
    const log: AuditLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toISOString(),
      userId: currentUser.id,
      actionType,
      targetType,
      targetId,
      targetName,
      details,
      previousValue,
      newValue
    };
    setAuditLogs(prev => [log, ...prev]);
    await configurationService.logActivity(log);
  };

  const recomputeAllHealthAndRisks = () => {
    const updatedTasks = tasks.map(t => ({
      ...t,
      riskScore: calculateTaskRisk(t, tasks)
    }));
    setTasks(updatedTasks);

    const updatedProjects = projects.map(proj => {
      const healthAnalysis = evaluateProjectHealth(proj, updatedTasks);
      return {
        ...proj,
        health: healthAnalysis.health,
        healthReason: healthAnalysis.reasons.join(' | ')
      };
    });
    setProjects(updatedProjects);

    const newNotifs = generateSystemNotifications(currentUserId, updatedTasks, updatedProjects);
    setNotifications(newNotifs);
  };

  // Microsoft Teams Actions (New Master Prompt)
  const connectTeams = async (email: string = 'ang.sukarno@modena.com') => {
    const connected = await teamsSyncService.connect(currentUserId, email);
    setTeamsConfig(connected);
    await addAuditLog('STATUS_CHANGE', 'MEETING', 'teams-integration', 'Microsoft Teams Integration', `Microsoft Teams account terhubung: ${email}`);
  };

  const disconnectTeams = async () => {
    const disconnected = await teamsSyncService.disconnect(currentUserId);
    setTeamsConfig(disconnected);
    await addAuditLog('STATUS_CHANGE', 'MEETING', 'teams-integration', 'Microsoft Teams Integration', `Microsoft Teams disconnected. Historical meetings dipertahankan.`);
  };

  const updateTeamsConfig = async (updates: Partial<TeamsIntegrationConfig>) => {
    const merged = { ...teamsConfig, ...updates };
    setTeamsConfig(merged);
    await teamsSyncService.updateIntegration(currentUserId, merged);
  };

  const syncTeamsMeetings = async (selectedPreviewItems?: TeamsImportPreviewItem[]): Promise<SyncSummaryResult> => {
    let itemsToSync = selectedPreviewItems;

    if (!itemsToSync) {
      const preview = await teamsSyncService.previewTeamsMeetings(currentUserId, 'THIS_MONTH', meetings);
      if (!preview.success || preview.meetings.length === 0) {
        return {
          success: preview.success,
          message: preview.message,
          createdCount: 0,
          updatedCount: 0,
          cancelledCount: 0,
          unchangedCount: 0,
          failedCount: 0,
          durationMs: 0,
          syncedMeetings: meetings,
          errorCategory: preview.errorCategory
        };
      }
      itemsToSync = preview.meetings;
    }

    const summary = await teamsSyncService.syncMeetings(currentUserId, meetings, projects, users, itemsToSync);
    
    if (isSupabaseConfigured()) {
      const refreshedMeetings = await meetingService.fetchMeetings();
      setMeetings(refreshedMeetings.length > 0 ? refreshedMeetings : summary.syncedMeetings);
    } else {
      setMeetings(summary.syncedMeetings);
    }

    const updatedLogs = await teamsSyncService.fetchSyncLogs(currentUserId);
    setTeamsSyncLogs(updatedLogs);
    setTeamsConfig(prev => ({
      ...prev,
      lastSyncAt: new Date().toISOString(),
      lastSyncStatus: summary.success ? 'SUCCESS' : 'FAILED',
    }));
    await addAuditLog('STATUS_CHANGE', 'MEETING', 'teams-sync', 'Microsoft Teams Sync', `Sync selesai: +${summary.createdCount} dibuat, ~${summary.updatedCount} diupdate, ${summary.cancelledCount} dibatalkan`);
    return summary;
  };

  const testTeamsConnection = async (): Promise<TeamsTestResult> => {
    return await teamsSyncService.testConnection(currentUserId);
  };

  const linkMeetingToTeams = async (meetingId: string) => {
    const m = meetings.find(x => x.id === meetingId);
    if (!m) return;
    const randomId = Math.random().toString(36).substring(2, 9);
    const joinUrl = `https://teams.microsoft.com/l/meetup-join/19%3ameeting_${randomId}?context=%7b%22Tid%22%3a%2272f988bf%22%7d`;

    const updatedMeeting: Meeting = {
      ...m,
      source: 'TEAMS_LINKED',
      externalProvider: 'MICROSOFT_TEAMS',
      externalMeetingId: `teams-mtg-${randomId}`,
      externalEventId: `teams-event-${randomId}`,
      externalJoinUrl: joinUrl,
      meetLink: joinUrl,
      syncStatus: 'SYNCED',
      lastSyncedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await meetingService.updateMeeting(meetingId, updatedMeeting);
    setMeetings(prev => prev.map(x => x.id === meetingId ? updatedMeeting : x));
    await addAuditLog('STATUS_CHANGE', 'MEETING', meetingId, m.title, `Meeting internal berhasil di-link ke Microsoft Teams`);
  };

  // Master Category CRUD
  const createCategory = async (catData: Partial<ProjectCategory>): Promise<{ success: boolean; category?: ProjectCategory; message?: string }> => {
    const code = (catData.code || '').trim().toUpperCase();
    const name = (catData.name || '').trim();

    if (!name) return { success: false, message: 'Category Name wajib diisi.' };
    if (!code) return { success: false, message: 'Category Code wajib diisi.' };

    if (categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
      return { success: false, message: `Category Name "${name}" sudah terdaftar.` };
    }
    if (categories.some(c => c.code.toUpperCase() === code.toUpperCase())) {
      return { success: false, message: `Category Code "${code}" sudah terdaftar.` };
    }

    const created = await categoryService.createCategory({
      ...catData,
      code,
      name,
      displayOrder: Number(catData.displayOrder) || (categories.length + 1),
    });

    const updatedList = [...categories, created].sort((a, b) => (a.displayOrder - b.displayOrder) || a.name.localeCompare(b.name));
    setCategories(updatedList);
    await addAuditLog('TASK_CREATED', 'PROJECT', created.id, created.name, `Master Project Category dibuat: [${created.code}] ${created.name}`);
    return { success: true, category: created };
  };

  const updateCategory = async (catId: string, updates: Partial<ProjectCategory>): Promise<{ success: boolean; message?: string }> => {
    const existing = categories.find(c => c.id === catId);
    if (!existing) return { success: false, message: 'Category tidak ditemukan.' };

    if (updates.name && updates.name.trim()) {
      const name = updates.name.trim();
      if (categories.some(c => c.id !== catId && c.name.toLowerCase() === name.toLowerCase())) {
        return { success: false, message: `Category Name "${name}" sudah digunakan oleh kategori lain.` };
      }
    }

    if (updates.code && updates.code.trim()) {
      const code = updates.code.trim().toUpperCase();
      if (categories.some(c => c.id !== catId && c.code.toUpperCase() === code.toUpperCase())) {
        return { success: false, message: `Category Code "${code}" sudah digunakan oleh kategori lain.` };
      }
    }

    await categoryService.updateCategory(catId, updates);
    const updatedList = categories.map(c => c.id === catId ? { ...c, ...updates } : c)
      .sort((a, b) => (a.displayOrder - b.displayOrder) || a.name.localeCompare(b.name));
    setCategories(updatedList);
    await addAuditLog('PROGRESS_UPDATE', 'PROJECT', catId, updates.name || existing.name, `Master Project Category diperbarui`);
    return { success: true, message: 'Category berhasil diperbarui.' };
  };

  const deleteCategory = async (catId: string): Promise<{ success: boolean; message?: string; relatedProjectCount?: number }> => {
    const targetCat = categories.find(c => c.id === catId);
    if (!targetCat) return { success: false, message: 'Category tidak ditemukan.' };

    const relatedProjects = projects.filter(p => p.category === targetCat.name || p.category === targetCat.code);
    if (relatedProjects.length > 0) {
      return {
        success: false,
        relatedProjectCount: relatedProjects.length,
        message: `Kategori "${targetCat.name}" masih digunakan oleh ${relatedProjects.length} project. Tidak dapat dihapus. Silakan nonaktifkan (Deactivate) jika tidak ingin digunakan lagi.`
      };
    }

    await categoryService.deleteCategory(catId);
    setCategories(prev => prev.filter(c => c.id !== catId));
    await addAuditLog('STATUS_CHANGE', 'PROJECT', catId, targetCat.name, `Master Project Category dihapus`);
    return { success: true, message: `Kategori ${targetCat.name} berhasil dihapus.` };
  };

  const toggleCategoryStatus = async (catId: string) => {
    const cat = categories.find(c => c.id === catId);
    if (!cat) return;
    const newStatus = cat.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    await updateCategory(catId, { status: newStatus });
  };

  // Project & Project Member Management (10B)
  const createProject = async (projectData: Partial<Project>): Promise<Project> => {
    const created = await projectService.createProject({
      ...projectData,
      managerId: projectData.managerId || currentUser.id,
    });
    setProjects(prev => [created, ...prev]);
    await addAuditLog('TASK_CREATED', 'PROJECT', created.id, created.name, `Project baru dibuat: ${created.code}`);
    return created;
  };

  const updateProject = async (projectId: string, updates: Partial<Project>) => {
    await projectService.updateProject(projectId, updates);
    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, ...updates } : p));
  };

  const archiveProject = async (projectId: string): Promise<{ success: boolean; message?: string }> => {
    const p = projects.find(x => x.id === projectId);
    if (!p) return { success: false, message: 'Project tidak ditemukan' };

    await projectService.updateProject(projectId, { status: 'archived' });
    setProjects(prev => prev.map(proj => proj.id === projectId ? { ...proj, status: 'archived' } : proj));
    await addAuditLog('STATUS_CHANGE', 'PROJECT', projectId, p.name, `Project diarsipkan (Soft delete)`);
    return { success: true, message: `Project ${p.name} berhasil diarsipkan.` };
  };

  const addProjectMember = async (projectId: string, userId: string, role: string) => {
    const targetProject = projects.find(p => p.id === projectId);
    if (!targetProject) return;

    if (targetProject.members.some(m => m.userId === userId)) {
      return;
    }

    const newMember: ProjectMember = {
      userId,
      role: role || 'Project Member',
      joinedAt: new Date().toISOString(),
    };

    const updatedMembers = [...targetProject.members, newMember];
    await projectService.updateProject(projectId, { members: updatedMembers });

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('project_members').insert({
          project_id: projectId,
          user_id: userId,
          role: newMember.role,
        });
      } catch (e) {
        console.error('Error inserting project member in Supabase:', e);
      }
    }

    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, members: updatedMembers } : p));
    const memberName = users.find(u => u.id === userId)?.name || 'User';
    await addAuditLog('MEMBER_ADDED', 'PROJECT', projectId, targetProject.name, `Member [${memberName}] ditambahkan ke project sebagai ${role}`);
  };

  const removeProjectMember = async (projectId: string, userId: string): Promise<{ success: boolean; message?: string; activeTaskCount?: number }> => {
    const targetProject = projects.find(p => p.id === projectId);
    if (!targetProject) return { success: false, message: 'Project tidak ditemukan' };

    const activeMemberTasks = tasks.filter(t => t.projectId === projectId && t.assigneeId === userId && t.status !== 'DONE' && t.status !== 'CANCELLED');
    if (activeMemberTasks.length > 0) {
      return {
        success: false,
        activeTaskCount: activeMemberTasks.length,
        message: `Member memiliki ${activeMemberTasks.length} task aktif dalam project ini. Reassign task sebelum mengeluarkan member.`
      };
    }

    const updatedMembers = targetProject.members.filter(m => m.userId !== userId);
    await projectService.updateProject(projectId, { members: updatedMembers });

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('project_members').delete().match({ project_id: projectId, user_id: userId });
      } catch (e) {
        console.error('Error removing project member in Supabase:', e);
      }
    }

    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, members: updatedMembers } : p));
    const memberName = users.find(u => u.id === userId)?.name || 'User';
    await addAuditLog('STATUS_CHANGE', 'PROJECT', projectId, targetProject.name, `Member [${memberName}] dikeluarkan dari project`);
    return { success: true, message: `Member ${memberName} berhasil dikeluarkan dari project.` };
  };

  // Task Actions & Historical Archive (10C)
  const createTask = async (taskData: Partial<Task>): Promise<Task> => {
    const proj = projects.find(p => p.id === taskData.projectId);
    const prefix = proj ? proj.code.split('-')[0] : 'TASK';
    const nextNum = Math.floor(100 + Math.random() * 900);
    const taskCode = taskData.taskCode || `${prefix}-${nextNum}`;

    const created = await taskService.createTask({
      ...taskData,
      taskCode,
      createdById: currentUser.id,
      isArchived: false,
    });

    setTasks(prev => [created, ...prev]);
    await addAuditLog('TASK_CREATED', 'TASK', created.id, created.title, `Task [${created.taskCode}] dibuat untuk: ${users.find(u => u.id === created.assigneeId)?.name}`);
    return created;
  };

  const updateTask = async (taskId: string, updates: Partial<Task>) => {
    await taskService.updateTask(taskId, updates);
    setTasks(prev => prev.map(t => {
      if (t.id === taskId) {
        const merged = { ...t, ...updates, updatedAt: new Date().toISOString() };
        merged.riskScore = calculateTaskRisk(merged, prev);
        return merged;
      }
      return t;
    }));
  };

  const archiveTask = async (taskId: string) => {
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask) return;
    if (targetTask.status !== 'DONE') {
      alert('Hanya task dengan status DONE yang dapat dipindahkan ke Historical Archive.');
      return;
    }

    await taskService.archiveTask(taskId);
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, isArchived: true, archivedAt: new Date().toISOString() } : t));
    await addAuditLog('STATUS_CHANGE', 'TASK', taskId, targetTask.title, `Task dipindahkan ke Historical Archive`);
  };

  const restoreTask = async (taskId: string) => {
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask) return;

    await taskService.restoreTask(taskId);
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, isArchived: false, archivedAt: undefined } : t));
    await addAuditLog('STATUS_CHANGE', 'TASK', taskId, targetTask.title, `Task dipulihkan dari Historical Archive`);
  };

  const changeTaskStatus = async (taskId: string, newStatus: TaskStatus, reasonOrWaitingFor?: string): Promise<{ success: boolean; message?: string }> => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return { success: false, message: 'Task tidak ditemukan' };

    if (newStatus === 'DONE') {
      const updatedTask: Task = {
        ...task,
        status: 'DONE',
        progress: 100,
        completedDate: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      updatedTask.riskScore = calculateTaskRisk(updatedTask, tasks);
      await taskService.updateTask(taskId, { status: 'DONE', progress: 100, completedDate: updatedTask.completedDate });
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
      await addAuditLog('STATUS_CHANGE', 'TASK', task.id, task.title, `Status selesai (DONE), progress otomatis 100%`, task.status, 'DONE');
      return { success: true, message: 'Task berhasil diselesaikan!' };
    }

    if (newStatus === 'BLOCKED') {
      const reason = reasonOrWaitingFor || task.blockedReason;
      if (!reason || reason.trim() === '') {
        return { success: false, message: 'Wajib mengisi alasan terhambat (Blocked Reason)!' };
      }
      const updatedTask: Task = {
        ...task,
        status: 'BLOCKED',
        blockedReason: reason,
        updatedAt: new Date().toISOString(),
      };
      updatedTask.riskScore = calculateTaskRisk(updatedTask, tasks);
      await taskService.updateTask(taskId, { status: 'BLOCKED', blockedReason: reason });
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
      await addAuditLog('STATUS_CHANGE', 'TASK', task.id, task.title, `Status BLOCKED: "${reason}"`, task.status, 'BLOCKED');
      return { success: true };
    }

    if (newStatus === 'WAITING') {
      const waiting = reasonOrWaitingFor || task.waitingFor;
      if (!waiting || waiting.trim() === '') {
        return { success: false, message: 'Wajib mengisi pihak/item yang ditunggu (Waiting For)!' };
      }
      const updatedTask: Task = {
        ...task,
        status: 'WAITING',
        waitingFor: waiting,
        updatedAt: new Date().toISOString(),
      };
      updatedTask.riskScore = calculateTaskRisk(updatedTask, tasks);
      await taskService.updateTask(taskId, { status: 'WAITING', waitingFor: waiting });
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
      await addAuditLog('STATUS_CHANGE', 'TASK', task.id, task.title, `Status WAITING: "${waiting}"`, task.status, 'WAITING');
      return { success: true };
    }

    const updatedTask: Task = {
      ...task,
      status: newStatus,
      updatedAt: new Date().toISOString(),
    };
    updatedTask.riskScore = calculateTaskRisk(updatedTask, tasks);
    await taskService.updateTask(taskId, { status: newStatus });
    setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
    await addAuditLog('STATUS_CHANGE', 'TASK', task.id, task.title, `Status diubah menjadi ${newStatus}`, task.status, newStatus);

    return { success: true };
  };

  const addTaskDailyUpdate = async (taskId: string, progress: number, note: string) => {
    await taskService.addDailyUpdate(taskId, currentUser.id, progress, note);
    setTasks(prev => prev.map(t => {
      if (t.id === taskId) {
        const oldProgress = t.progress;
        const newStatus: TaskStatus = progress >= 100 ? 'DONE' : (t.status === 'TO_DO' ? 'IN_PROGRESS' : t.status);
        const updated: Task = {
          ...t,
          progress,
          status: newStatus,
          completedDate: progress >= 100 ? new Date().toISOString() : t.completedDate,
          dailyUpdates: [
            {
              id: `upd-${Date.now()}`,
              date: new Date().toISOString().split('T')[0],
              progress,
              note,
              authorId: currentUser.id,
              createdAt: new Date().toISOString(),
            },
            ...t.dailyUpdates
          ],
          updatedAt: new Date().toISOString(),
        };
        updated.riskScore = calculateTaskRisk(updated, prev);
        addAuditLog(
          'PROGRESS_UPDATE', 
          'TASK', 
          t.id, 
          t.title, 
          `Update harian: ${oldProgress}% → ${progress}%. Note: "${note}"`,
          `${oldProgress}%`,
          `${progress}%`
        );
        return updated;
      }
      return t;
    }));
  };

  const addTaskComment = async (taskId: string, text: string) => {
    await taskService.addComment(taskId, currentUser.id, text);
    setTasks(prev => prev.map(t => {
      if (t.id === taskId) {
        return {
          ...t,
          comments: [...t.comments, {
            id: `c-${Date.now()}`,
            authorId: currentUser.id,
            text,
            createdAt: new Date().toISOString(),
          }],
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    }));
  };

  const deleteTask = async (taskId: string) => {
    const t = tasks.find(x => x.id === taskId);
    if (t) {
      await taskService.deleteTask(taskId);
      setTasks(prev => prev.filter(x => x.id !== taskId));
      await addAuditLog('STATUS_CHANGE', 'TASK', taskId, t.title, `Task dihapus`);
    }
  };

  // Meeting & Meeting Participant Management (10D) + Teams Meeting Creation
  const createMeeting = async (meetingData: Partial<Meeting>): Promise<Meeting> => {
    let finalMeetingData = { ...meetingData };

    if (
      meetingData.meetingType === 'TEAMS' || 
      (teamsConfig.status === 'CONNECTED' && teamsConfig.defaultMeetingSource === 'MICROSOFT_TEAMS' && meetingData.source !== 'INTERNAL')
    ) {
      const teamsOnlineData = await teamsSyncService.createOnlineTeamsMeeting(
        meetingData, 
        currentUser.id, 
        teamsConfig.accountEmail || currentUser.email
      );
      finalMeetingData = { ...finalMeetingData, ...teamsOnlineData };
    }

    const created = await meetingService.createMeeting({
      ...finalMeetingData,
      organizerId: currentUser.id,
      source: finalMeetingData.source || 'INTERNAL',
      syncStatus: finalMeetingData.syncStatus || 'INTERNAL_ONLY',
    });

    setMeetings(prev => [created, ...prev]);
    await addAuditLog(
      'MEETING_CONVERT', 
      'MEETING', 
      created.id, 
      created.title, 
      `Meeting dijadwalkan [${created.source}]: ${created.date} ${created.startTime}`
    );
    return created;
  };

  const updateMeeting = async (meetingId: string, updates: Partial<Meeting>) => {
    const targetMeeting = meetings.find(m => m.id === meetingId);
    let finalUpdates = { ...updates, updatedAt: new Date().toISOString() };

    // If meeting is synced with Teams, update sync timestamp
    if (targetMeeting && (targetMeeting.source === 'MICROSOFT_TEAMS' || targetMeeting.source === 'TEAMS_LINKED')) {
      finalUpdates.syncStatus = 'SYNCED';
      finalUpdates.lastSyncedAt = new Date().toISOString();
    }

    await meetingService.updateMeeting(meetingId, finalUpdates);
    setMeetings(prev => prev.map(m => m.id === meetingId ? { ...m, ...finalUpdates } : m));
  };

  const addMeetingParticipant = async (meetingId: string, userId: string, addToProjectIfMissing: boolean = false): Promise<{ success: boolean; message?: string }> => {
    const targetMeeting = meetings.find(m => m.id === meetingId);
    if (!targetMeeting) return { success: false, message: 'Meeting tidak ditemukan' };

    if (targetMeeting.participantIds.includes(userId)) {
      return { success: false, message: 'User sudah terdaftar sebagai peserta meeting ini.' };
    }

    const updatedParticipantIds = [...targetMeeting.participantIds, userId];
    await meetingService.updateMeeting(meetingId, { participantIds: updatedParticipantIds });

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('meeting_participants').insert({
          meeting_id: meetingId,
          user_id: userId,
        });
      } catch (e) {
        console.error('Error inserting meeting participant in Supabase:', e);
      }
    }

    if (addToProjectIfMissing && targetMeeting.projectId) {
      await addProjectMember(targetMeeting.projectId, userId, 'Project Member');
    }

    setMeetings(prev => prev.map(m => m.id === meetingId ? { ...m, participantIds: updatedParticipantIds } : m));
    const userName = users.find(u => u.id === userId)?.name || 'User';
    await addAuditLog('STATUS_CHANGE', 'MEETING', meetingId, targetMeeting.title, `Peserta [${userName}] ditambahkan ke meeting`);
    return { success: true, message: `Peserta ${userName} berhasil ditambahkan.` };
  };

  const removeMeetingParticipant = async (meetingId: string, userId: string): Promise<{ success: boolean; message?: string; hasActionItems?: boolean }> => {
    const targetMeeting = meetings.find(m => m.id === meetingId);
    if (!targetMeeting) return { success: false, message: 'Meeting tidak ditemukan' };

    const hasActionItems = targetMeeting.actionItems.some(ai => ai.assigneeId === userId);
    const updatedParticipantIds = targetMeeting.participantIds.filter(id => id !== userId);

    await meetingService.updateMeeting(meetingId, { participantIds: updatedParticipantIds });

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('meeting_participants').delete().match({ meeting_id: meetingId, user_id: userId });
      } catch (e) {
        console.error('Error removing meeting participant in Supabase:', e);
      }
    }

    setMeetings(prev => prev.map(m => m.id === meetingId ? { ...m, participantIds: updatedParticipantIds } : m));
    const userName = users.find(u => u.id === userId)?.name || 'User';
    await addAuditLog('STATUS_CHANGE', 'MEETING', meetingId, targetMeeting.title, `Peserta [${userName}] dikeluarkan dari meeting`);
    return { 
      success: true, 
      hasActionItems, 
      message: `Peserta ${userName} dikeluarkan dari meeting.` 
    };
  };

  const convertActionItemToTask = async (meetingId: string, actionItemId: string): Promise<Task | null> => {
    const meeting = meetings.find(m => m.id === meetingId);
    if (!meeting) return null;

    const item = meeting.actionItems.find(ai => ai.id === actionItemId);
    if (!item) return null;

    const proj = projects.find(p => p.id === meeting.projectId);
    const prefix = proj ? proj.code.split('-')[0] : 'TASK';
    const nextNum = Math.floor(100 + Math.random() * 900);
    const taskCode = `${prefix}-${nextNum}`;

    const newTask = await taskService.createTask({
      taskCode,
      title: item.title,
      description: `Action item dari hasil meeting: "${meeting.title}" (${meeting.source}) pada tanggal ${meeting.date}.\nCatatan: ${item.notes || '-'}`,
      projectId: meeting.projectId,
      assigneeId: item.assigneeId || currentUser.id,
      createdById: currentUser.id,
      priority: item.priority || 'HIGH',
      status: 'TO_DO',
      startDate: meeting.date,
      dueDate: item.dueDate || meeting.date,
      dueTime: '17:00',
      estimatedHours: 4,
      sourceMeetingId: meeting.id,
      sourceMeetingTitle: meeting.title,
      sourceActionItemId: item.id,
      isArchived: false,
    });

    setTasks(prev => [newTask, ...prev]);

    await meetingService.markActionItemConverted(actionItemId, newTask.id);

    setMeetings(prev => prev.map(m => {
      if (m.id === meetingId) {
        return {
          ...m,
          actionItems: m.actionItems.map(ai => ai.id === actionItemId ? { ...ai, isConverted: true, convertedToTaskId: newTask.id } : ai)
        };
      }
      return m;
    }));

    await addAuditLog(
      'MEETING_CONVERT', 
      'TASK', 
      newTask.id, 
      newTask.title, 
      `Action Item dikonversi menjadi Task [${newTask.taskCode}] dari meeting "${meeting.title}"`
    );

    return newTask;
  };

  const submitCheckIn = async (selectedTaskIds: string[], plannedHours: number, focusNote?: string) => {
    const today = new Date().toISOString().split('T')[0];
    const newCheckIn: DailyCheckIn = {
      id: `chk-${Date.now()}`,
      userId: currentUser.id,
      date: today,
      selectedTaskIds,
      checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      plannedHours,
      focusNote,
    };

    await dailyActivityService.submitCheckIn(newCheckIn);
    setCheckIns(prev => [newCheckIn, ...prev.filter(c => !(c.userId === currentUser.id && c.date === today))]);
    await addAuditLog(
      'DAILY_CHECKIN', 
      'CHECKIN', 
      newCheckIn.id, 
      `Daily Morning Check-In (${today})`, 
      `Memilih ${selectedTaskIds.length} task fokus (${plannedHours} jam). Catatan: "${focusNote || '-'}"`
    );
  };

  const submitCheckOut = async (
    incompleteReasons: { taskId: string; taskTitle: string; reason: 'Waiting' | 'Blocked' | 'Not Started' | 'Scope Creep' | 'Other'; notes: string }[],
    reflectionNotes: string
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const myTasksToday = tasks.filter(t => t.assigneeId === currentUser.id && !t.isArchived);
    const completedCount = myTasksToday.filter(t => t.status === 'DONE').length;
    const inProgressCount = myTasksToday.filter(t => t.status === 'IN_PROGRESS' || t.status === 'TO_DO').length;
    const overdueCount = myTasksToday.filter(t => t.status !== 'DONE' && t.dueDate < today).length;

    const newCheckOut: DailyCheckOut = {
      id: `chkout-${Date.now()}`,
      userId: currentUser.id,
      date: today,
      checkOutTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      completedTaskCount: completedCount,
      inProgressCount: inProgressCount,
      overdueCount: overdueCount,
      incompleteReasons,
      reflectionNotes,
    };

    await dailyActivityService.submitCheckOut(newCheckOut);
    setCheckOuts(prev => [newCheckOut, ...prev.filter(c => !(c.userId === currentUser.id && c.date === today))]);
    await addAuditLog(
      'DAILY_CHECKOUT', 
      'CHECKIN', 
      newCheckOut.id, 
      `Daily Evening Check-Out (${today})`, 
      `Check-out submit: ${completedCount} completed, ${incompleteReasons.length} task(s) uncompleted with documented reasons.`
    );
  };

  const markNotificationAsRead = async (notificationId: string) => {
    await notificationService.markAsRead(notificationId);
    setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n));
  };

  const markAllNotificationsAsRead = async () => {
    await notificationService.markAllAsRead(currentUser.id);
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const updateSystemConfig = async (newConfig: Partial<SystemConfig>) => {
    const merged: SystemConfig = {
      ...systemConfig,
      ...newConfig,
      lastUpdated: new Date().toISOString(),
      updatedBy: currentUser.name,
    };
    setSystemConfig(merged);
    await configurationService.updateSystemConfig(merged, currentUser.id);
  };

  const saveSupabaseRuntimeConfig = async (url: string, key: string): Promise<boolean> => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('beeang_custom_supabase_url', url.trim());
      localStorage.setItem('beeang_custom_supabase_key', key.trim());
    }
    const testResult = await testSupabaseConnection(url.trim(), key.trim());
    if (testResult.success) {
      setConnectionStatus('CONNECTED');
      setConnectionLatency(testResult.latencyMs);
      await syncAllData();
      return true;
    } else {
      setConnectionStatus('DISCONNECTED');
      setSyncError(testResult.message);
      return false;
    }
  };

  // Reset & Data Initialization (10A)
  const resetDatabaseData = async (option: 'DELETE_ALL' | 'RESET_SAMPLE'): Promise<{ success: boolean; message: string; summary?: DataResetSummary }> => {
    syncEpochRef.current++; // Invalidate any running background fetch
    if (option === 'DELETE_ALL') {
      const res = await dataResetService.deleteAllData();
      if (res.success) {
        setProjects([]);
        setTasks([]);
        setMeetings([]);
        setUsers([]);
        setCategories([]);
        setCheckIns([]);
        setCheckOuts([]);
        setNotifications([]);
        setAuditLogs([]);
        setServiceRequests([]);
        setDeliverables([]);
        setChangeRequests([]);
        setRequirementDocuments([]);
        setDocumentApprovalHistories([]);
        setGenericStatusHistories([]);
        setKPIConfigurations([]);
        setKPIAuditLogs([]);
        setKPIResults([]);
        setTeamsSyncLogs([]);
      }
      return { success: true, message: res.message, summary: res };
    } else {
      const res = await dataResetService.resetWithSampleData(currentUser?.id || 'user-ang');
      if (res.success) {
        setProjects(INITIAL_PROJECTS);
        setTasks(INITIAL_TASKS);
        setMeetings(INITIAL_MEETINGS);
        setUsers(INITIAL_USERS);
        setCategories(INITIAL_CATEGORIES);
        setCheckIns(INITIAL_CHECKINS);
        setCheckOuts(INITIAL_CHECKOUTS);
        setAuditLogs(INITIAL_AUDIT_LOGS);
        setNotifications(generateSystemNotifications(currentUser?.id || 'user-ang', INITIAL_TASKS, INITIAL_PROJECTS));
        setServiceRequests(INITIAL_SERVICE_REQUESTS);
        setDeliverables(INITIAL_DELIVERABLES);
        setChangeRequests(INITIAL_CHANGE_REQUESTS);
        setRequirementDocuments(INITIAL_REQUIREMENT_DOCUMENTS);
        setDocumentApprovalHistories(INITIAL_APPROVAL_HISTORIES);
        setGenericStatusHistories(INITIAL_GENERIC_STATUS_HISTORIES);
        setKPIConfigurations(INITIAL_KPI_CONFIGURATIONS);
        setKPIAuditLogs(INITIAL_KPI_AUDIT_LOGS);
        setKPIResults([]);
      }
      return res;
    }
  };

  // ==============================================================================
  // KPI OPERATIONAL ACTION HANDLERS (Raw Data Generation)
  // ==============================================================================

  const createServiceRequest = async (data: {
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
  }): Promise<ServiceRequest> => {
    const { serviceRequest, history, audit } = createServiceRequestRecord(data, currentUser.id, currentUser.name);
    await serviceRequestService.persistServiceRequest(serviceRequest);
    setServiceRequests(prev => [serviceRequest, ...prev]);
    setGenericStatusHistories(prev => [history, ...prev]);
    setAuditLogs(prev => [audit, ...prev]);
    return serviceRequest;
  };

  const updateServiceRequestStatus = async (
    srId: string, 
    newStatus: ServiceRequestStatus, 
    resolutionNote?: string, 
    rootCause?: string
  ): Promise<void> => {
    const target = serviceRequests.find(s => s.id === srId);
    if (!target) return;

    const { updatedSr, history, audit } = updateSRService(
      target, 
      newStatus, 
      currentUser.id, 
      currentUser.name, 
      resolutionNote, 
      rootCause
    );

    await serviceRequestService.persistServiceRequest(updatedSr);
    setServiceRequests(prev => prev.map(s => s.id === srId ? updatedSr : s));
    setGenericStatusHistories(prev => [history, ...prev]);
    setAuditLogs(prev => [audit, ...prev]);
  };

  const createDeliverable = async (data: {
    projectId: string;
    deliverableName: string;
    description: string;
    owner: string;
    plannedDate: string;
    baselineDate?: string;
  }): Promise<Deliverable> => {
    const { deliverable, history, audit } = createDeliverableRecord(data, currentUser.id, currentUser.name);
    await deliverableService.persistDeliverable(deliverable);
    setDeliverables(prev => [deliverable, ...prev]);
    setGenericStatusHistories(prev => [history, ...prev]);
    setAuditLogs(prev => [audit, ...prev]);
    return deliverable;
  };

  const updateDeliverableDecision = async (
    deliverableId: string,
    decision: 'ACCEPTED' | 'REJECTED' | 'SUBMITTED',
    qualityStatus?: DeliverableQualityStatus,
    comment?: string
  ): Promise<void> => {
    const target = deliverables.find(d => d.id === deliverableId);
    if (!target) return;

    const { updatedDeliverable, history, audit } = updateDelivService(
      target,
      decision,
      currentUser.id,
      currentUser.name,
      qualityStatus,
      comment
    );

    await deliverableService.persistDeliverable(updatedDeliverable);
    setDeliverables(prev => prev.map(d => d.id === deliverableId ? updatedDeliverable : d));
    setGenericStatusHistories(prev => [history, ...prev]);
    setAuditLogs(prev => [audit, ...prev]);
  };

  const createChangeRequest = async (data: {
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
  }): Promise<ChangeRequest> => {
    const { changeRequest, history, audit } = createChangeRequestRecord(data, currentUser.id, currentUser.name);
    await changeRequestService.createChangeRequest(changeRequest);
    setChangeRequests(prev => [changeRequest, ...prev]);
    setGenericStatusHistories(prev => [history, ...prev]);
    setAuditLogs(prev => [audit, ...prev]);
    return changeRequest;
  };

  const updateChangeRequestStatus = async (
    crId: string,
    newStatus: ChangeRequestStatus,
    comment?: string
  ): Promise<void> => {
    const target = changeRequests.find(c => c.id === crId);
    if (!target) return;

    const { updatedCr, history, audit } = updateCRService(
      target,
      newStatus,
      currentUser.id,
      currentUser.name,
      comment
    );

    await changeRequestService.updateChangeRequest(crId, updatedCr);
    setChangeRequests(prev => prev.map(c => c.id === crId ? updatedCr : c));
    setGenericStatusHistories(prev => [history, ...prev]);
    setAuditLogs(prev => [audit, ...prev]);
  };

  const deleteChangeRequest = async (crId: string): Promise<boolean> => {
    const target = changeRequests.find(c => c.id === crId);
    if (!target) return false;

    await changeRequestService.deleteChangeRequest(crId);
    setChangeRequests(prev => prev.filter(c => c.id !== crId));
    await addAuditLog('CHANGE_REQUEST_ACTION', 'CHANGE_REQUEST', crId, target.crNumber, `Change Request ${target.crNumber} dihapus`);
    return true;
  };

  const createRequirementDocument = async (data: {
    projectId: string;
    documentType: RequirementDocType;
    title: string;
    owner: string;
    author: string;
    summary?: string;
    fileUrl?: string;
    documentNumber?: string;
    versionNumber?: number;
  }): Promise<RequirementDocument> => {
    const { document, history, audit } = createRequirementDocumentRecord(data, currentUser.id, currentUser.name);
    await requirementDocumentService.persistDocument(document);
    setRequirementDocuments(prev => [document, ...prev]);
    setGenericStatusHistories(prev => [history, ...prev]);
    setAuditLogs(prev => [audit, ...prev]);
    return document;
  };

  const submitDocumentForApproval = async (
    documentId: string,
    approvers: Array<{ id: string; name: string; role: string; level: number }>
  ): Promise<void> => {
    const target = requirementDocuments.find(d => d.id === documentId);
    if (!target) return;

    const { updatedDoc, approvalSteps, history, audit } = submitDocService(
      target,
      approvers,
      currentUser.id,
      currentUser.name
    );

    await requirementDocumentService.persistDocument(updatedDoc);
    setRequirementDocuments(prev => prev.map(d => d.id === documentId ? updatedDoc : d));
    setDocumentApprovalHistories(prev => [...approvalSteps, ...prev]);
    setGenericStatusHistories(prev => [history, ...prev]);
    setAuditLogs(prev => [audit, ...prev]);
  };

  const processApproverDecision = async (
    documentId: string,
    stepId: string,
    decision: 'APPROVED' | 'REJECTED' | 'REVISION_REQUIRED',
    comment: string
  ): Promise<void> => {
    const targetDoc = requirementDocuments.find(d => d.id === documentId);
    if (!targetDoc) return;

    const docSteps = documentApprovalHistories.filter(h => h.documentId === documentId);

    const { updatedDoc, updatedSteps, history, audit } = processDocService(
      targetDoc,
      docSteps,
      stepId,
      decision,
      comment,
      currentUser.id,
      currentUser.name
    );

    await requirementDocumentService.persistDocument(updatedDoc);
    setRequirementDocuments(prev => prev.map(d => d.id === documentId ? updatedDoc : d));
    setDocumentApprovalHistories(prev => 
      prev.map(h => {
        const found = updatedSteps.find(s => s.id === h.id);
        return found || h;
      })
    );
    if (history) setGenericStatusHistories(prev => [history, ...prev]);
    if (audit) setAuditLogs(prev => [audit, ...prev]);
  };

  // KPI Master Data Operations
  const createKPIConfiguration = async (
    configData: Partial<KPIConfiguration>
  ): Promise<{ success: boolean; config?: KPIConfiguration; message?: string }> => {
    const rawCode = (configData.kpiCode || '').trim().toUpperCase();
    const name = (configData.kpiName || '').trim();
    const category = (configData.category || '').trim();

    if (!rawCode) return { success: false, message: 'KPI Code wajib diisi.' };
    if (!name) return { success: false, message: 'KPI Name wajib diisi.' };
    if (!category) return { success: false, message: 'Category wajib diisi.' };

    if (kpiConfigurations.some(c => c.kpiCode.toUpperCase() === rawCode)) {
      return { success: false, message: `KPI Code "${rawCode}" sudah terdaftar (Code must be unique).` };
    }

    const newConfig: KPIConfiguration = {
      id: `kpi-cfg-${rawCode.toLowerCase()}-${Date.now()}`,
      kpiCode: rawCode,
      kpiKey: configData.kpiKey || rawCode.toLowerCase().replace(/[^a-z0-9]/g, '_'),
      kpiName: name,
      description: configData.description || '',
      category,
      subCategory: configData.subCategory,
      owner: configData.owner || currentUser.name,
      measurementType: configData.measurementType || 'Number',
      unit: configData.unit || 'Units',
      direction: configData.direction || 'HIGHER_IS_BETTER',
      calculationMethod: configData.calculationMethod || 'Average',
      targetOperator: configData.targetOperator || '>=',
      targetValue: Number(configData.targetValue ?? 0),
      targetValueSecondary: configData.targetValueSecondary,
      warningOperator: configData.warningOperator || (configData.direction === 'LOWER_IS_BETTER' ? '>' : '<'),
      warningValue: Number(configData.warningValue ?? configData.targetValue ?? 0),
      criticalOperator: configData.criticalOperator || (configData.direction === 'LOWER_IS_BETTER' ? '>' : '<'),
      criticalValue: Number(configData.criticalValue ?? configData.targetValue ?? 0),
      measurementPeriod: configData.measurementPeriod || 'Monthly',
      workingCalendarType: configData.workingCalendarType || 'Business Days',
      workingCalendar: configData.workingCalendar || DEFAULT_WORKING_CALENDAR,
      workingHoursStart: configData.workingHoursStart || '08:00',
      workingHoursEnd: configData.workingHoursEnd || '17:00',
      sourceModule: configData.sourceModule || 'Project',
      sourceEntity: configData.sourceEntity,
      sourceField: configData.sourceField,
      startField: configData.startField,
      endField: configData.endField,
      calculationField: configData.calculationField,
      customFormulaSnippet: configData.customFormulaSnippet,
      filterScope: configData.filterScope,
      decimalPlaces: configData.decimalPlaces ?? 1,
      displayFormat: configData.displayFormat || 'Number',
      dashboardVisibility: configData.dashboardVisibility ?? true,
      reportVisibility: configData.reportVisibility ?? true,
      status: configData.status || 'ACTIVE',
      version: 1,
      createdBy: currentUser.id,
      createdByName: currentUser.name,
      createdAt: new Date().toISOString(),
      updatedBy: currentUser.id,
      updatedByName: currentUser.name,
      updatedAt: new Date().toISOString()
    };

    const newAuditLog: KPIAuditLog = {
      id: `kpi-log-${Date.now()}`,
      kpiId: newConfig.id,
      kpiCode: newConfig.kpiCode,
      kpiName: newConfig.kpiName,
      action: 'CREATE',
      version: 1,
      changedSummary: `Master KPI ${newConfig.kpiCode} dibuat dengan target ${newConfig.targetOperator} ${newConfig.targetValue} ${newConfig.unit}`,
      performedBy: currentUser.id,
      performedByName: currentUser.name,
      performedAt: new Date().toISOString()
    };

    setKPIConfigurations(prev => [newConfig, ...prev]);
    setKPIAuditLogs(prev => [newAuditLog, ...prev]);
    await addAuditLog('TASK_CREATED', 'TASK', newConfig.id, newConfig.kpiName, `Master KPI Configuration [${newConfig.kpiCode}] dibuat`);

    return { success: true, config: newConfig };
  };

  const updateKPIConfiguration = async (
    idOrKey: string,
    updates: Partial<KPIConfiguration>,
    changeSummary?: string
  ): Promise<{ success: boolean; message?: string }> => {
    const existing = kpiConfigurations.find(c => c.id === idOrKey || c.kpiKey === idOrKey || c.kpiCode === idOrKey);
    if (!existing) return { success: false, message: 'KPI Configuration tidak ditemukan.' };

    // If code changed, check uniqueness
    if (updates.kpiCode && updates.kpiCode.trim()) {
      const newCode = updates.kpiCode.trim().toUpperCase();
      if (kpiConfigurations.some(c => c.id !== existing.id && c.kpiCode.toUpperCase() === newCode)) {
        return { success: false, message: `KPI Code "${newCode}" sudah digunakan oleh KPI lain.` };
      }
    }

    const nextVersion = (existing.version || 1) + 1;
    const summary = changeSummary || `KPI diperbarui ke Version ${nextVersion}`;

    const updatedConfig: KPIConfiguration = {
      ...existing,
      ...updates,
      kpiCode: (updates.kpiCode || existing.kpiCode).trim().toUpperCase(),
      version: nextVersion,
      updatedBy: currentUser.id,
      updatedByName: currentUser.name,
      updatedAt: new Date().toISOString()
    };

    const newAuditLog: KPIAuditLog = {
      id: `kpi-log-${Date.now()}`,
      kpiId: existing.id,
      kpiCode: updatedConfig.kpiCode,
      kpiName: updatedConfig.kpiName,
      action: 'UPDATE',
      version: nextVersion,
      changedSummary: summary,
      performedBy: currentUser.id,
      performedByName: currentUser.name,
      performedAt: new Date().toISOString()
    };

    setKPIConfigurations(prev => prev.map(c => c.id === existing.id ? updatedConfig : c));
    setKPIAuditLogs(prev => [newAuditLog, ...prev]);
    await addAuditLog('PROGRESS_UPDATE', 'TASK', existing.id, updatedConfig.kpiName, `Master KPI Configuration [${updatedConfig.kpiCode}] diperbarui (v${nextVersion})`);

    return { success: true, message: 'KPI Configuration berhasil diperbarui.' };
  };

  const deleteKPIConfiguration = async (
    id: string
  ): Promise<{ success: boolean; message?: string; archived?: boolean }> => {
    const target = kpiConfigurations.find(c => c.id === id);
    if (!target) return { success: false, message: 'KPI Configuration tidak ditemukan.' };

    // Check if target is referenced by historical KPI results or transactions (Rule 23 & 28)
    const hasHistoricalResult = kpiResults.some(r => r.kpiConfigurationId === id || r.kpiCode === target.kpiCode);
    const isStandardKPI = ['SR-001', 'PRJ-001', 'DEL-001', 'CR-001', 'REQ-001', 'DOC-001'].includes(target.kpiCode);

    if (hasHistoricalResult || isStandardKPI) {
      // Soft Archive to protect history integrity
      const updatedConfig: KPIConfiguration = {
        ...target,
        status: 'ARCHIVED',
        updatedBy: currentUser.id,
        updatedByName: currentUser.name,
        updatedAt: new Date().toISOString()
      };

      const auditLog: KPIAuditLog = {
        id: `kpi-log-${Date.now()}`,
        kpiId: target.id,
        kpiCode: target.kpiCode,
        kpiName: target.kpiName,
        action: 'ARCHIVE',
        version: target.version,
        changedSummary: 'KPI dialihkan ke status ARCHIVED karena memiliki data historis/master sistem.',
        performedBy: currentUser.id,
        performedByName: currentUser.name,
        performedAt: new Date().toISOString()
      };

      setKPIConfigurations(prev => prev.map(c => c.id === id ? updatedConfig : c));
      setKPIAuditLogs(prev => [auditLog, ...prev]);
      await addAuditLog('STATUS_CHANGE', 'TASK', target.id, target.kpiName, `Master KPI [${target.kpiCode}] diarsipkan (ARCHIVED)`);

      return {
        success: true,
        archived: true,
        message: `This KPI has historical data and cannot be permanently deleted. Status otomatis diset ke ARCHIVED agar laporan historis tetap valid.`
      };
    }

    // Clean Hard Delete for unused configurations
    const auditLog: KPIAuditLog = {
      id: `kpi-log-${Date.now()}`,
      kpiId: target.id,
      kpiCode: target.kpiCode,
      kpiName: target.kpiName,
      action: 'DELETE',
      version: target.version,
      changedSummary: `KPI [${target.kpiCode}] dihapus permanen.`,
      performedBy: currentUser.id,
      performedByName: currentUser.name,
      performedAt: new Date().toISOString()
    };

    setKPIConfigurations(prev => prev.filter(c => c.id !== id));
    setKPIAuditLogs(prev => [auditLog, ...prev]);
    await addAuditLog('STATUS_CHANGE', 'TASK', target.id, target.kpiName, `Master KPI [${target.kpiCode}] dihapus permanen`);

    return { success: true, message: `KPI ${target.kpiCode} berhasil dihapus.` };
  };

  const duplicateKPIConfiguration = async (
    id: string
  ): Promise<{ success: boolean; config?: KPIConfiguration; message?: string }> => {
    const source = kpiConfigurations.find(c => c.id === id);
    if (!source) return { success: false, message: 'Source KPI tidak ditemukan.' };

    const newCode = generateNextKPICode(source.kpiCode, kpiConfigurations);
    const duplicated: KPIConfiguration = {
      ...source,
      id: `kpi-cfg-${newCode.toLowerCase()}-${Date.now()}`,
      kpiCode: newCode,
      kpiKey: `${source.kpiKey || 'kpi'}_copy_${Date.now()}`,
      kpiName: `${source.kpiName} (Duplicate)`,
      description: `Duplicated from [${source.kpiCode}] ${source.kpiName}. ${source.description}`,
      version: 1,
      status: 'ACTIVE',
      createdBy: currentUser.id,
      createdByName: currentUser.name,
      createdAt: new Date().toISOString(),
      updatedBy: currentUser.id,
      updatedByName: currentUser.name,
      updatedAt: new Date().toISOString()
    };

    const auditLog: KPIAuditLog = {
      id: `kpi-log-${Date.now()}`,
      kpiId: duplicated.id,
      kpiCode: duplicated.kpiCode,
      kpiName: duplicated.kpiName,
      action: 'DUPLICATE',
      version: 1,
      changedSummary: `Duplicated from [${source.kpiCode}] ${source.kpiName}`,
      performedBy: currentUser.id,
      performedByName: currentUser.name,
      performedAt: new Date().toISOString()
    };

    setKPIConfigurations(prev => [duplicated, ...prev]);
    setKPIAuditLogs(prev => [auditLog, ...prev]);
    await addAuditLog('TASK_CREATED', 'TASK', duplicated.id, duplicated.kpiName, `Master KPI diduplikasi: [${duplicated.kpiCode}] ${duplicated.kpiName}`);

    return { success: true, config: duplicated, message: `KPI berhasil diduplikasi menjadi ${newCode}.` };
  };

  const toggleKPIStatus = async (id: string): Promise<void> => {
    const target = kpiConfigurations.find(c => c.id === id);
    if (!target) return;

    const newStatus = target.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const updated: KPIConfiguration = {
      ...target,
      status: newStatus,
      updatedBy: currentUser.id,
      updatedByName: currentUser.name,
      updatedAt: new Date().toISOString()
    };

    const auditLog: KPIAuditLog = {
      id: `kpi-log-${Date.now()}`,
      kpiId: target.id,
      kpiCode: target.kpiCode,
      kpiName: target.kpiName,
      action: newStatus === 'ACTIVE' ? 'ACTIVATE' : 'DEACTIVATE',
      version: target.version,
      changedSummary: `Status KPI diubah menjadi ${newStatus}`,
      performedBy: currentUser.id,
      performedByName: currentUser.name,
      performedAt: new Date().toISOString()
    };

    setKPIConfigurations(prev => prev.map(c => c.id === id ? updated : c));
    setKPIAuditLogs(prev => [auditLog, ...prev]);
    await addAuditLog('STATUS_CHANGE', 'TASK', target.id, target.kpiName, `Status Master KPI [${target.kpiCode}] diubah menjadi ${newStatus}`);
  };

  const importKPIConfigurations = async (
    newConfigs: KPIConfiguration[]
  ): Promise<{ success: boolean; importedCount: number; message: string }> => {
    if (!newConfigs || newConfigs.length === 0) {
      return { success: false, importedCount: 0, message: 'Tidak ada data konfigurasi valid untuk diimpor.' };
    }

    const currentCodes = new Set(kpiConfigurations.map(c => c.kpiCode.toUpperCase()));
    const validToImport: KPIConfiguration[] = [];

    newConfigs.forEach(item => {
      const codeUpper = item.kpiCode.toUpperCase();
      if (!currentCodes.has(codeUpper)) {
        currentCodes.add(codeUpper);
        validToImport.push({
          ...item,
          createdBy: currentUser.id,
          createdByName: currentUser.name,
          updatedBy: currentUser.id,
          updatedByName: currentUser.name,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }
    });

    if (validToImport.length === 0) {
      return { success: false, importedCount: 0, message: 'Semua KPI Code dalam file impor sudah ada di sistem (Duplicate skipped).' };
    }

    const newAuditLogs: KPIAuditLog[] = validToImport.map(c => ({
      id: `kpi-log-${Date.now()}-${c.kpiCode}`,
      kpiId: c.id,
      kpiCode: c.kpiCode,
      kpiName: c.kpiName,
      action: 'CREATE',
      version: 1,
      changedSummary: `Diimpor dari file master data (${validToImport.length} items batch).`,
      performedBy: currentUser.id,
      performedByName: currentUser.name,
      performedAt: new Date().toISOString()
    }));

    setKPIConfigurations(prev => [...validToImport, ...prev]);
    setKPIAuditLogs(prev => [...newAuditLogs, ...prev]);
    await addAuditLog('TASK_CREATED', 'TASK', 'bulk-import', 'Master KPI Import', `Berhasil mengimpor ${validToImport.length} KPI configurations`);

    return {
      success: true,
      importedCount: validToImport.length,
      message: `Berhasil mengimpor ${validToImport.length} KPI configurations.`
    };
  };

  // ---------------------------------------------------------------------------
  // AUTH & MASTER USER HANDLERS
  // ---------------------------------------------------------------------------
  const [authStatus, setAuthStatus] = useState<AuthStatus>('AUTH_LOADING');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isSigningOut, setIsSigningOut] = useState<boolean>(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(() => {
    return authService.isRecoveryFlow();
  });

  // Perform clean in-memory & local-storage state reset for user session data
  const performLocalSignOutCleanup = useCallback(() => {
    // 1. Reset user state
    setUsers([]);
    setCurrentUserId(DEFAULT_FALLBACK_USER.id);

    // 2. Reset operational entities
    setProjects([]);
    setTasks([]);
    setMeetings([]);
    setNotifications([]);
    setCheckIns([]);
    setCheckOuts([]);
    setServiceRequests([]);
    setDeliverables([]);
    setChangeRequests([]);
    setRequirementDocuments([]);
    setDocumentApprovalHistories([]);
    setGenericStatusHistories([]);
    setKPIResults([]);

    // 3. Clear user & business localStorage keys (preserving system config)
    try {
      const keysToClear = [
        STORAGE_KEYS.USERS,
        STORAGE_KEYS.CURRENT_USER_ID,
        STORAGE_KEYS.PROJECTS,
        STORAGE_KEYS.TASKS,
        STORAGE_KEYS.MEETINGS,
        STORAGE_KEYS.NOTIFICATIONS,
        STORAGE_KEYS.CHECKINS,
        STORAGE_KEYS.CHECKOUTS,
        STORAGE_KEYS.SERVICE_REQUESTS,
        STORAGE_KEYS.DELIVERABLES,
        STORAGE_KEYS.CHANGE_REQUESTS,
        STORAGE_KEYS.REQUIREMENT_DOCUMENTS,
        STORAGE_KEYS.APPROVAL_HISTORIES,
        STORAGE_KEYS.GENERIC_STATUS_HISTORIES,
        STORAGE_KEYS.KPI_RESULTS,
        'beeang_current_auth_profile',
      ];
      keysToClear.forEach(k => localStorage.removeItem(k));
    } catch (err) {
      console.warn('[AppContext] Storage cleanup warning:', err);
    }
  }, []);

  // Initial Auth Session Check
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        if (authService.isRecoveryFlow()) {
          setIsPasswordRecovery(true);
        }

        const { user } = await authService.getInitialSession();
        if (!isMounted) return;
        if (user && user.status !== 'INACTIVE' && user.status !== 'SUSPENDED') {
          setUsers(prev => {
            if (!prev.some(u => u.id === user.id)) {
              return [user, ...prev];
            }
            return prev.map(u => u.id === user.id ? user : u);
          });
          setCurrentUserId(user.id);
          setIsAuthenticated(true);
          setAuthStatus('AUTHENTICATED');
          await syncAllData();
        } else {
          if (user && (user.status === 'INACTIVE' || user.status === 'SUSPENDED')) {
            await authService.signOut();
          }
          performLocalSignOutCleanup();
          setIsAuthenticated(false);
          setAuthStatus('UNAUTHENTICATED');
        }
      } catch (err) {
        console.warn('[AppContext] initAuth error:', err);
        if (isMounted) {
          performLocalSignOutCleanup();
          setIsAuthenticated(false);
          setAuthStatus('UNAUTHENTICATED');
        }
      }
    };

    initAuth();

    const { data: { subscription } } = authService.onAuthStateChange(async (event, session, profile) => {
      if (!isMounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setIsAuthenticated(false);
        setAuthStatus('UNAUTHENTICATED');
        return;
      }

      if (session?.user) {
        if (profile && (profile.status === 'INACTIVE' || profile.status === 'SUSPENDED')) {
          await authService.signOut();
          performLocalSignOutCleanup();
          setIsAuthenticated(false);
          setAuthStatus('UNAUTHENTICATED');
          return;
        }

        setIsAuthenticated(true);
        setAuthStatus('AUTHENTICATED');
        if (profile) {
          setUsers(prev => {
            if (!prev.some(u => u.id === profile.id)) {
              return [profile, ...prev];
            }
            return prev.map(u => u.id === profile.id ? profile : u);
          });
          setCurrentUserId(profile.id);
        }
      } else if (event === 'SIGNED_OUT') {
        performLocalSignOutCleanup();
        setIsAuthenticated(false);
        setAuthStatus('UNAUTHENTICATED');
      }
    });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, [performLocalSignOutCleanup, syncAllData]);

  const signIn = async (email: string, password: string): Promise<AuthSessionResult> => {
    const res = await authService.signIn(email, password);
    if (res.user) {
      setIsAuthenticated(true);
      setAuthStatus('AUTHENTICATED');
      setUsers(prev => {
        if (!prev.some(u => u.id === res.user!.id)) {
          return [res.user!, ...prev];
        }
        return prev.map(u => u.id === res.user!.id ? res.user! : u);
      });
      setCurrentUserId(res.user.id);
      await syncAllData();
    }
    return res;
  };

  const signUp = async (email: string, password: string, fullName: string, options?: any): Promise<AuthSessionResult> => {
    const res = await authService.signUp(email, password, fullName, options);
    if (res.user) {
      setIsAuthenticated(true);
      setAuthStatus('AUTHENTICATED');
      setUsers(prev => [res.user!, ...prev.filter(u => u.id !== res.user!.id)]);
      setCurrentUserId(res.user.id);
    }
    return res;
  };

  const signOut = async (force: boolean = false): Promise<boolean> => {
    if (!force && typeof window !== 'undefined') {
      const confirmed = window.confirm('Apakah Anda yakin ingin keluar (Sign Out) dari BeeAng?');
      if (!confirmed) return false;
    }

    setIsSigningOut(true);
    setSignOutError(null);

    try {
      const res = await authService.signOut();
      if (!res.success && res.error) {
        setSignOutError(res.error);
        console.error('[AppContext] Sign out notice:', res.error);
      }

      performLocalSignOutCleanup();
      setIsAuthenticated(false);
      setAuthStatus('UNAUTHENTICATED');
      return true;
    } catch (err: any) {
      console.error('[AppContext] Unexpected error during sign out:', err);
      performLocalSignOutCleanup();
      setIsAuthenticated(false);
      setAuthStatus('UNAUTHENTICATED');
      return true;
    } finally {
      setIsSigningOut(false);
    }
  };

  const resetPassword = async (email: string) => {
    return await authService.resetPasswordForEmail(email);
  };

  const updateUserPassword = async (password: string) => {
    const res = await authService.updateUserPassword(password);
    if (res.success) {
      setIsPasswordRecovery(false);
      setIsAuthenticated(true);
      setAuthStatus('AUTHENTICATED');
      await syncAllData();
    }
    return res;
  };

  const updateProfile = async (userId: string, updates: Partial<User>) => {
    const res = await authService.updateProfile(userId, updates);
    if (res.success) {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, ...updates } : u));
      await addAuditLog('STATUS_CHANGE', 'TASK', userId, updates.name || 'User', `User profile updated`);
    }
    return res;
  };

  const createMember = async (memberData: Partial<MemberRecord>): Promise<MemberRecord> => {
    const created = await memberService.createMember(memberData, currentUser.id);
    setUsers(prev => [created, ...prev.filter(u => u.id !== created.id)]);
    await addAuditLog('STATUS_CHANGE', 'TASK', created.id, created.name, `Master User dibuat: ${created.name} (${created.role})`);
    return created;
  };

  const updateMember = async (memberId: string, updates: Partial<MemberRecord>): Promise<void> => {
    await memberService.updateMember(memberId, updates, currentUser.id);
    setUsers(prev => prev.map(u => u.id === memberId ? { ...u, ...updates } : u));
    await addAuditLog('STATUS_CHANGE', 'TASK', memberId, updates.name || 'User', `Master User diupdate`);
  };

  const deleteMember = async (memberId: string): Promise<{ success: boolean; message?: string }> => {
    if (currentUser.role !== 'admin' && currentUser.role !== 'project_manager') {
      return { success: false, message: 'Hanya Administrator yang memiliki wewenang untuk menghapus member.' };
    }

    const targetUser = users.find(u => u.id === memberId);
    if (!targetUser) {
      return { success: false, message: 'Member tidak ditemukan.' };
    }

    // Protection for last active administrator
    if (targetUser.role === 'admin') {
      const activeAdminCount = users.filter(u => u.role === 'admin' && (u.status || 'ACTIVE') === 'ACTIVE').length;
      if (activeAdminCount <= 1) {
        return { 
          success: false, 
          message: 'Gagal menghapus member: Member ini adalah satu-satunya Administrator aktif yang tersisa. Sistem wajib memiliki minimal satu Administrator!' 
        };
      }
    }

    const res = await memberService.deleteMember(memberId, currentUser.id);
    if (res.success) {
      setUsers(prev => prev.filter(u => u.id !== memberId));
      await addAuditLog('STATUS_CHANGE', 'TASK', memberId, targetUser.name, `Master User dihapus: ${targetUser.name}`);
      // Refresh from profiles to ensure database synchronization
      const freshProfiles = await authService.fetchProfiles();
      if (freshProfiles && freshProfiles.length > 0) {
        setUsers(freshProfiles);
      }
    }
    return res;
  };

  const changeMemberRole = async (memberId: string, newRole: UserRole): Promise<{ success: boolean; message?: string }> => {
    if (currentUser.role !== 'admin') {
      return { success: false, message: 'Hanya Administrator yang memiliki wewenang untuk mengubah role member.' };
    }

    const targetUser = users.find(u => u.id === memberId);
    if (!targetUser) {
      return { success: false, message: 'Member tidak ditemukan.' };
    }

    // Protection against downgrading the last active administrator
    if (targetUser.role === 'admin' && newRole !== 'admin') {
      const activeAdminCount = users.filter(u => u.role === 'admin' && (u.status || 'ACTIVE') === 'ACTIVE').length;
      if (activeAdminCount <= 1) {
        return { 
          success: false, 
          message: 'Gagal mengubah role: Member ini adalah satu-satunya Administrator aktif yang tersisa. Sistem wajib memiliki minimal satu Administrator!' 
        };
      }
    }

    const res = await memberService.changeMemberRole(memberId, newRole, currentUser.id);
    if (res.success) {
      setUsers(prev => prev.map(u => u.id === memberId ? { ...u, role: newRole } : u));
      await addAuditLog('STATUS_CHANGE', 'TASK', memberId, targetUser.name, `Role User ${targetUser.name} diubah menjadi ${newRole}`);
      // Refresh from profiles to ensure database synchronization
      const freshProfiles = await authService.fetchProfiles();
      if (freshProfiles && freshProfiles.length > 0) {
        setUsers(freshProfiles);
      }
    }
    return res;
  };

  const deactivateMember = async (memberId: string): Promise<{ success: boolean; message?: string }> => {
    const targetUser = users.find(u => u.id === memberId);
    if (targetUser?.role === 'admin') {
      const activeAdminCount = users.filter(u => u.role === 'admin' && (u.status || 'ACTIVE') === 'ACTIVE').length;
      if (activeAdminCount <= 1) {
        return { 
          success: false, 
          message: 'Tidak dapat menonaktifkan member: Ini adalah satu-satunya Administrator aktif yang tersisa!' 
        };
      }
    }

    await memberService.deactivateMember(memberId, currentUser.id);
    setUsers(prev => prev.map(u => u.id === memberId ? { ...u, status: 'INACTIVE' } : u));
    await addAuditLog('STATUS_CHANGE', 'TASK', memberId, 'User', `Master User dinonaktifkan (INACTIVE)`);
    return { success: true, message: 'User berhasil dinonaktifkan (Status: INACTIVE).' };
  };

  const reactivateMember = async (memberId: string): Promise<void> => {
    await memberService.reactivateMember(memberId, currentUser.id);
    setUsers(prev => prev.map(u => u.id === memberId ? { ...u, status: 'ACTIVE' } : u));
    await addAuditLog('STATUS_CHANGE', 'TASK', memberId, 'User', `Master User diaktifkan kembali (ACTIVE)`);
  };

  const resetToDefaultData = () => {
    try {
      localStorage.clear();
    } catch {}
    syncAllData();
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todayCheckIn = checkIns.find(c => c.userId === currentUser.id && c.date === todayStr);
  const todayCheckOut = checkOuts.find(c => c.userId === currentUser.id && c.date === todayStr);

  return (
    <AppContext.Provider value={{
      currentUser,
      users,
      setCurrentUser: (u) => setCurrentUserId(u.id),
      categories,
      projects,
      tasks,
      meetings,
      notifications,
      checkIns,
      checkOuts,
      auditLogs,
      todayCheckIn,
      todayCheckOut,
      systemConfig,
      serviceRequests,
      deliverables,
      changeRequests,
      requirementDocuments,
      documentApprovalHistories,
      genericStatusHistories,
      kpiConfigurations,
      kpiAuditLogs,
      kpiResults,
      createServiceRequest,
      updateServiceRequestStatus,
      createDeliverable,
      updateDeliverableDecision,
      createChangeRequest,
      updateChangeRequestStatus,
      deleteChangeRequest,
      createRequirementDocument,
      submitDocumentForApproval,
      processApproverDecision,
      createKPIConfiguration,
      updateKPIConfiguration,
      deleteKPIConfiguration,
      duplicateKPIConfiguration,
      toggleKPIStatus,
      importKPIConfigurations,
      teamsConfig,
      teamsSyncLogs,
      connectTeams,
      disconnectTeams,
      updateTeamsConfig,
      syncTeamsMeetings,
      testTeamsConnection,
      linkMeetingToTeams,
      isSupabaseActive,
      isSyncing,
      lastSyncedAt,
      syncError,
      connectionStatus,
      connectionLatency,
      syncAllData,
      testConnection: configurationService.testConnection,
      saveSupabaseRuntimeConfig,
      isAuthenticated,
      authStatus,
      isSigningOut,
      signOutError,
      isPasswordRecovery,
      setIsPasswordRecovery,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updateUserPassword,
      updateProfile,
      createMember,
      updateMember,
      deleteMember,
      changeMemberRole,
      deactivateMember,
      reactivateMember,
      createCategory,
      updateCategory,
      deleteCategory,
      toggleCategoryStatus,
      createProject,
      updateProject,
      archiveProject,
      addProjectMember,
      removeProjectMember,
      createTask,
      updateTask,
      archiveTask,
      restoreTask,
      changeTaskStatus,
      addTaskDailyUpdate,
      addTaskComment,
      deleteTask,
      createMeeting,
      updateMeeting,
      addMeetingParticipant,
      removeMeetingParticipant,
      convertActionItemToTask,
      submitCheckIn,
      submitCheckOut,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      updateSystemConfig,
      resetDatabaseData,
      resetToDefaultData,
      getTableCounts: dataResetService.getTableCounts,
      recomputeAllHealthAndRisks,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
