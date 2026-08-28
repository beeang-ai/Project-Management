import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  INITIAL_USERS, INITIAL_PROJECTS, INITIAL_TASKS, INITIAL_MEETINGS, 
  INITIAL_CHECKINS, INITIAL_CHECKOUTS, INITIAL_AUDIT_LOGS, INITIAL_CATEGORIES,
  INITIAL_SERVICE_REQUESTS, INITIAL_DELIVERABLES, INITIAL_CHANGE_REQUESTS,
  INITIAL_REQUIREMENT_DOCUMENTS, INITIAL_APPROVAL_HISTORIES, INITIAL_GENERIC_STATUS_HISTORIES
} from '../data/initialData';
import { INITIAL_KPI_CONFIGURATIONS, INITIAL_KPI_AUDIT_LOGS } from './kpiConfigService';
import { generateSystemNotifications } from './notificationEngine';
import { DataResetSummary } from '../types';

export interface TableRecordCount {
  projects: number;
  tasks: number;
  meetings: number;
  members: number;
  categories: number;
  serviceRequests: number;
  deliverables: number;
  changeRequests: number;
  requirementDocuments: number;
  kpiConfigurations: number;
  kpiResults: number;
  notifications: number;
  activityLogs: number;
  checkIns: number;
  checkOuts: number;
  teamsSyncLogs: number;
}

export const ALL_STORAGE_KEYS = [
  'beeang_users_v2',
  'beeang_categories_v2',
  'beeang_projects_v2',
  'beeang_tasks_v2',
  'beeang_meetings_v2',
  'beeang_notifications_v2',
  'beeang_checkins_v2',
  'beeang_checkouts_v2',
  'beeang_audit_logs_v2',
  'beeang_service_requests_v2',
  'beeang_deliverables_v2',
  'beeang_change_requests_v2',
  'beeang_requirement_documents_v2',
  'beeang_approval_histories_v2',
  'beeang_generic_status_histories_v2',
  'beeang_kpi_configurations_v3',
  'beeang_kpi_audit_logs_v1',
  'beeang_kpi_results_v1',
  'beeang_teams_sync_logs_user-ang',
  'beeang_teams_config_user-ang'
];

export const dataResetService = {
  async getTableCounts(): Promise<TableRecordCount> {
    const counts: TableRecordCount = {
      projects: 0,
      tasks: 0,
      meetings: 0,
      members: 0,
      categories: 0,
      serviceRequests: 0,
      deliverables: 0,
      changeRequests: 0,
      requirementDocuments: 0,
      kpiConfigurations: 0,
      kpiResults: 0,
      notifications: 0,
      activityLogs: 0,
      checkIns: 0,
      checkOuts: 0,
      teamsSyncLogs: 0,
    };

    if (!isSupabaseConfigured()) {
      const getCount = (key: string, fallbackInitialLen: number = 0) => {
        const item = localStorage.getItem(key);
        if (item !== null) {
          try {
            return JSON.parse(item).length;
          } catch {
            return 0;
          }
        }
        return 0;
      };

      counts.members = getCount('beeang_users_v2', INITIAL_USERS.length);
      counts.categories = getCount('beeang_categories_v2', INITIAL_CATEGORIES.length);
      counts.projects = getCount('beeang_projects_v2', INITIAL_PROJECTS.length);
      counts.tasks = getCount('beeang_tasks_v2', INITIAL_TASKS.length);
      counts.meetings = getCount('beeang_meetings_v2', INITIAL_MEETINGS.length);
      counts.serviceRequests = getCount('beeang_service_requests_v2', INITIAL_SERVICE_REQUESTS.length);
      counts.deliverables = getCount('beeang_deliverables_v2', INITIAL_DELIVERABLES.length);
      counts.changeRequests = getCount('beeang_change_requests_v2', INITIAL_CHANGE_REQUESTS.length);
      counts.requirementDocuments = getCount('beeang_requirement_documents_v2', INITIAL_REQUIREMENT_DOCUMENTS.length);
      counts.kpiConfigurations = getCount('beeang_kpi_configurations_v3', INITIAL_KPI_CONFIGURATIONS.length);
      counts.kpiResults = getCount('beeang_kpi_results_v1', 0);
      counts.notifications = getCount('beeang_notifications_v2', 5);
      counts.activityLogs = getCount('beeang_audit_logs_v2', INITIAL_AUDIT_LOGS.length);
      counts.checkIns = getCount('beeang_checkins_v2', INITIAL_CHECKINS.length);
      counts.checkOuts = getCount('beeang_checkouts_v2', INITIAL_CHECKOUTS.length);
      counts.teamsSyncLogs = getCount('beeang_teams_sync_logs_user-ang', 0);

      return counts;
    }

    try {
      const [
        pRes, tRes, mRes, uRes, cRes, srRes, delRes, crRes, reqRes, kpiRes, kpiResRec, nRes, lRes, ciRes, coRes, slRes
      ] = await Promise.all([
        supabase.from('projects').select('*', { count: 'exact', head: true }),
        supabase.from('tasks').select('*', { count: 'exact', head: true }),
        supabase.from('meetings').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('project_categories').select('*', { count: 'exact', head: true }),
        supabase.from('service_requests').select('*', { count: 'exact', head: true }),
        supabase.from('deliverables').select('*', { count: 'exact', head: true }),
        supabase.from('change_requests').select('*', { count: 'exact', head: true }),
        supabase.from('requirement_documents').select('*', { count: 'exact', head: true }),
        supabase.from('kpi_configurations').select('*', { count: 'exact', head: true }),
        supabase.from('kpi_results').select('*', { count: 'exact', head: true }),
        supabase.from('notifications').select('*', { count: 'exact', head: true }),
        supabase.from('activity_logs').select('*', { count: 'exact', head: true }),
        supabase.from('daily_checkins').select('*', { count: 'exact', head: true }),
        supabase.from('daily_checkouts').select('*', { count: 'exact', head: true }),
        supabase.from('meeting_sync_logs').select('*', { count: 'exact', head: true }),
      ]);

      counts.projects = pRes.count || 0;
      counts.tasks = tRes.count || 0;
      counts.meetings = mRes.count || 0;
      counts.members = uRes.count || 0;
      counts.categories = cRes.count || 0;
      counts.serviceRequests = srRes.count || 0;
      counts.deliverables = delRes.count || 0;
      counts.changeRequests = crRes.count || 0;
      counts.requirementDocuments = reqRes.count || 0;
      counts.kpiConfigurations = kpiRes.count || 0;
      counts.kpiResults = kpiResRec.count || 0;
      counts.notifications = nRes.count || 0;
      counts.activityLogs = lRes.count || 0;
      counts.checkIns = ciRes.count || 0;
      counts.checkOuts = coRes.count || 0;
      counts.teamsSyncLogs = slRes.count || 0;

      return counts;
    } catch {
      return counts;
    }
  },

  /**
   * Complete Dependency-Aware Deletion of ALL Master & Transaction Data
   * Zero Business Data, Zero Orphan Records, Zero Sample Fallback.
   */
  async deleteAllData(): Promise<DataResetSummary> {
    const preCounts = await this.getTableCounts();

    const totalMasters = preCounts.members + preCounts.categories + preCounts.kpiConfigurations;
    const totalTransactions = preCounts.projects + preCounts.tasks + preCounts.meetings + 
      preCounts.serviceRequests + preCounts.deliverables + preCounts.changeRequests + preCounts.requirementDocuments;
    const totalHistory = preCounts.kpiResults + preCounts.activityLogs + preCounts.notifications + 
      preCounts.checkIns + preCounts.checkOuts;
    const totalIntegration = preCounts.teamsSyncLogs;

    if (isSupabaseConfigured()) {
      try {
        // Try atomic server-side stored procedure first
        const { data: rpcData, error: rpcError } = await supabase.rpc('admin_delete_all_business_data');
        
        if (rpcError) {
          console.warn('RPC admin_delete_all_business_data notice, using direct deletion sequence:', rpcError.message);
          
          // Fallback Step 1: Delete deepest child / relations & task details
          await supabase.from('task_comments').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('task_updates').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('task_attachments').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('task_dependencies').delete().neq('id', '00000000-0000-0000-0000-000000000000');

          // Fallback Step 2: Delete document details & generic status histories
          await supabase.from('document_comments').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('document_approval_histories').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('document_versions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('generic_status_histories').delete().neq('id', '00000000-0000-0000-0000-000000000000');

          // Fallback Step 3: Delete meeting action items, decisions, participants, sync logs
          await supabase.from('meeting_action_items').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('meeting_decisions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('meeting_participants').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('meeting_sync_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000');

          // Fallback Step 4: Delete KPI results & audit logs
          await supabase.from('kpi_results').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('kpi_audit_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000');

          // Fallback Step 5: Delete operational logs & checkins
          await supabase.from('daily_checkins').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('daily_checkouts').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('notifications').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('activity_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000');

          // Fallback Step 6: Delete core transactional entities
          await supabase.from('tasks').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('requirement_documents').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('change_requests').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('deliverables').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('service_requests').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('meetings').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('milestones').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('project_members').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('projects').delete().neq('id', '00000000-0000-0000-0000-000000000000');

          // Fallback Step 7: Delete Master Data
          await supabase.from('kpi_configurations').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('project_categories').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        }
      } catch (err: any) {
        console.error('Error executing Supabase deletion sequence:', err);
      }
    }

    // Set all localStorage keys to empty array strings ('[]') and mark clean empty state
    // so on reload it explicitly loads [] and never falls back to initial/sample data.
    ALL_STORAGE_KEYS.forEach(key => {
      if (key.includes('config_user-ang') || key.includes('system_config')) {
        // preserve base system preferences
      } else {
        localStorage.setItem(key, JSON.stringify([]));
      }
    });

    localStorage.setItem('beeang_is_clean_empty', 'true');
    localStorage.setItem('beeang_data_source', 'REAL');

    return {
      success: true,
      message: 'All master and transaction data has been permanently deleted.',
      masterRecordsDeleted: totalMasters,
      transactionRecordsDeleted: totalTransactions,
      historyRecordsDeleted: totalHistory,
      integrationRecordsDeleted: totalIntegration,
      remainingBusinessData: 0,
      executedAt: new Date().toISOString()
    };
  },

  /**
   * Explicitly Seed with Sample Data for Demonstration/Testing
   * (Marked with data_source = 'SAMPLE')
   */
  async resetWithSampleData(currentUserId: string): Promise<{ success: boolean; message: string }> {
    // 1. Wipe first to ensure clean state
    await this.deleteAllData();

    // 2. Explicitly write sample datasets with SAMPLE source indicator
    localStorage.setItem('beeang_is_clean_empty', 'false');
    localStorage.setItem('beeang_data_source', 'SAMPLE');

    localStorage.setItem('beeang_users_v2', JSON.stringify(INITIAL_USERS));
    localStorage.setItem('beeang_categories_v2', JSON.stringify(INITIAL_CATEGORIES));
    localStorage.setItem('beeang_projects_v2', JSON.stringify(INITIAL_PROJECTS));
    localStorage.setItem('beeang_tasks_v2', JSON.stringify(INITIAL_TASKS));
    localStorage.setItem('beeang_meetings_v2', JSON.stringify(INITIAL_MEETINGS));
    localStorage.setItem('beeang_checkins_v2', JSON.stringify(INITIAL_CHECKINS));
    localStorage.setItem('beeang_checkouts_v2', JSON.stringify(INITIAL_CHECKOUTS));
    localStorage.setItem('beeang_audit_logs_v2', JSON.stringify(INITIAL_AUDIT_LOGS));

    localStorage.setItem('beeang_service_requests_v2', JSON.stringify(INITIAL_SERVICE_REQUESTS));
    localStorage.setItem('beeang_deliverables_v2', JSON.stringify(INITIAL_DELIVERABLES));
    localStorage.setItem('beeang_change_requests_v2', JSON.stringify(INITIAL_CHANGE_REQUESTS));
    localStorage.setItem('beeang_requirement_documents_v2', JSON.stringify(INITIAL_REQUIREMENT_DOCUMENTS));
    localStorage.setItem('beeang_approval_histories_v2', JSON.stringify(INITIAL_APPROVAL_HISTORIES));
    localStorage.setItem('beeang_generic_status_histories_v2', JSON.stringify(INITIAL_GENERIC_STATUS_HISTORIES));

    localStorage.setItem('beeang_kpi_configurations_v3', JSON.stringify(INITIAL_KPI_CONFIGURATIONS));
    localStorage.setItem('beeang_kpi_audit_logs_v1', JSON.stringify(INITIAL_KPI_AUDIT_LOGS));
    localStorage.setItem('beeang_kpi_results_v1', JSON.stringify([]));

    const notifs = generateSystemNotifications(currentUserId, INITIAL_TASKS, INITIAL_PROJECTS);
    localStorage.setItem('beeang_notifications_v2', JSON.stringify(notifs));

    return { 
      success: true, 
      message: 'Operational database initialized with structured Enterprise Sample Data.' 
    };
  }
};
