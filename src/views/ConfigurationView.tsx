import React, { useState, useEffect } from 'react';
import { 
  Settings, Database, Bell, Globe, ShieldCheck, RefreshCw, 
  CheckCircle2, AlertTriangle, XCircle, Clock, Zap, Check, Lock, Info, Server,
  Users, FolderKanban, CheckSquare, Layers, FileSpreadsheet, Plus, Edit2, Trash2,
  Search, Filter, ExternalLink, Download, ArrowRight, Eye, UserPlus, UserCheck, ShieldAlert,
  RotateCcw, AlertOctagon, Flame, Tag, Power, Video, CheckCheck, Key, Link as LinkIcon,
  Copy, History, Upload, Activity, Sliders, ChevronDown, ChevronUp, CheckCircle, BarChart3
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { SUPABASE_URL, ConnectionTestResult } from '../lib/supabase';
import { User, Project, Task, UserRole, UserStatus, TaskStatus, TaskPriority, ProjectCategory, TeamsIntegrationConfig, KPIConfiguration, KPIAuditLog, DataResetSummary } from '../types';
import { TableRecordCount } from '../services/dataResetService';
import { TeamsTestResult, SyncSummaryResult } from '../services/teamsSyncService';
import { KPIConfigModal } from '../components/kpi/KPIConfigModal';
import { KPIAuditLogModal } from '../components/kpi/KPIAuditLogModal';
import { KPIImportExportModal } from '../components/kpi/KPIImportExportModal';
import { DeleteAllDataConfirmationModal } from '../components/modals/DeleteAllDataConfirmationModal';
import { UserDetailModal } from '../components/modals/UserDetailModal';
import { formatKPIValue, formatThresholdDisplay } from '../services/kpiConfigService';

type ConfigTab = 
  | 'database' 
  | 'kpi-sla'
  | 'integrations-teams'
  | 'general' 
  | 'notifications' 
  | 'master-members' 
  | 'master-categories'
  | 'master-projects' 
  | 'master-tasks' 
  | 'master-metadata' 
  | 'all-transactions'
  | 'data-reset';

export const ConfigurationView: React.FC = () => {
  const { 
    currentUser, users, categories, projects, tasks, meetings, auditLogs, notifications, checkIns, checkOuts,
    systemConfig, updateSystemConfig, 
    connectionStatus, connectionLatency, lastSyncedAt, isSyncing, 
    syncAllData, testConnection, saveSupabaseRuntimeConfig,
    createMember, updateMember, deleteMember, changeMemberRole, deactivateMember, reactivateMember,
    createCategory, updateCategory, deleteCategory, toggleCategoryStatus,
    createProject, updateProject, archiveProject,
    createTask, updateTask, deleteTask, changeTaskStatus,
    resetDatabaseData, getTableCounts,
    teamsConfig, teamsSyncLogs, connectTeams, disconnectTeams, updateTeamsConfig, syncTeamsMeetings, testTeamsConnection,
    kpiConfigurations, kpiAuditLogs, kpiResults,
    createKPIConfiguration, updateKPIConfiguration, deleteKPIConfiguration,
    duplicateKPIConfiguration, toggleKPIStatus, importKPIConfigurations
  } = useApp();

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'project_manager';
  const isSuperAdmin = currentUser?.role === 'admin';
  const [activeTab, setActiveTab] = useState<ConfigTab>('database');

  // Microsoft Teams Integration States (Section 3, 27, 28, 29, 31)
  const [teamsSyncMode, setTeamsSyncMode] = useState<'AUTOMATIC' | 'MANUAL'>(teamsConfig.syncMode || 'AUTOMATIC');
  const [teamsImportMeetings, setTeamsImportMeetings] = useState(teamsConfig.importTeamsMeetings ?? true);
  const [teamsImportOutlook, setTeamsImportOutlook] = useState(teamsConfig.importOutlookCalendar ?? true);
  const [teamsSyncUpdates, setTeamsSyncUpdates] = useState(teamsConfig.syncMeetingUpdates ?? true);
  const [teamsSyncCancellations, setTeamsSyncCancellations] = useState(teamsConfig.syncCancellations ?? true);
  const [teamsSyncParticipants, setTeamsSyncParticipants] = useState(teamsConfig.syncParticipants ?? true);
  const [teamsDefaultSource, setTeamsDefaultSource] = useState<'MICROSOFT_TEAMS' | 'INTERNAL'>(teamsConfig.defaultMeetingSource || 'MICROSOFT_TEAMS');
  
  const [isTestingTeams, setIsTestingTeams] = useState(false);
  const [teamsTestResult, setTeamsTestResult] = useState<TeamsTestResult | null>(null);
  const [isSyncingTeamsManual, setIsSyncingTeamsManual] = useState(false);
  const [teamsSyncSummaryModal, setTeamsSyncSummaryModal] = useState<SyncSummaryResult | null>(null);
  const [showTeamsDisconnectModal, setShowTeamsDisconnectModal] = useState(false);
  const [showTeamsConnectModal, setShowTeamsConnectModal] = useState(false);
  const [teamsConnectEmail, setTeamsConnectEmail] = useState('ang.sukarno@modena.com');

  // General form states
  const [appName, setAppName] = useState(systemConfig.appName);
  const [tagline, setTagline] = useState(systemConfig.tagline);
  const [language, setLanguage] = useState(systemConfig.language);
  const [timezone, setTimezone] = useState(systemConfig.timezone);
  const [currency, setCurrency] = useState(systemConfig.currency);
  const [dateFormat, setDateFormat] = useState(systemConfig.dateFormat);
  const [timeFormat, setTimeFormat] = useState(systemConfig.timeFormat);

  // Notification settings
  const [morningReminderTime, setMorningReminderTime] = useState(systemConfig.morningReminderTime);
  const [eveningCheckoutTime, setEveningCheckoutTime] = useState(systemConfig.eveningCheckoutTime);
  const [escalationEnabled, setEscalationEnabled] = useState(systemConfig.escalationEnabled);
  const [dailyReminder, setDailyReminder] = useState(true);
  const [deadlineWarning, setDeadlineWarning] = useState(true);
  const [overdueWarning, setOverdueWarning] = useState(true);
  const [meetingReminder, setMeetingReminder] = useState(true);

  // Supabase runtime credentials config
  const [supabaseUrlInput, setSupabaseUrlInput] = useState(SUPABASE_URL || '');
  const [supabaseKeyInput, setSupabaseKeyInput] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Master Member States
  const [memberSearch, setMemberSearch] = useState('');
  const [memberRoleFilter, setMemberRoleFilter] = useState<string>('ALL');
  const [memberStatusFilter, setMemberStatusFilter] = useState<string>('ALL');
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState<User | null>(null);
  const [viewingMember, setViewingMember] = useState<User | null>(null);
  const [roleChangingMember, setRoleChangingMember] = useState<User | null>(null);
  const [selectedNewRole, setSelectedNewRole] = useState<UserRole>('member');
  const [deletingMember, setDeletingMember] = useState<User | null>(null);
  const [isSubmittingMemberAction, setIsSubmittingMemberAction] = useState(false);
  const [memberActionError, setMemberActionError] = useState<string | null>(null);
  const [memberName, setMemberName] = useState('');
  const [memberDisplayName, setMemberDisplayName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberEmployeeCode, setMemberEmployeeCode] = useState('');
  const [memberRole, setMemberRole] = useState<UserRole>('member');
  const [memberStatus, setMemberStatus] = useState<UserStatus>('ACTIVE');
  const [memberDept, setMemberDept] = useState('Digital Transformation');
  const [memberJobTitle, setMemberJobTitle] = useState('Analyst / Specialist');
  const [memberAvatar, setMemberAvatar] = useState('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150');

  // Master Project Category States (New Prompt Requirements)
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryStatusFilter, setCategoryStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ProjectCategory | null>(null);
  const [viewingCategory, setViewingCategory] = useState<ProjectCategory | null>(null);
  const [catName, setCatName] = useState('');
  const [catCode, setCatCode] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catStatus, setCatStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [catDisplayOrder, setCatDisplayOrder] = useState<number>(1);
  const [catFormError, setCatFormError] = useState<string | null>(null);

  // Master Project States
  const [projectSearch, setProjectSearch] = useState('');
  const [projectStatusFilter, setProjectStatusFilter] = useState<string>('ALL');

  // Master Task States
  const [taskSearch, setTaskSearch] = useState('');
  const [taskStatusFilter, setTaskStatusFilter] = useState<string>('ALL');
  const [taskProjectFilter, setTaskProjectFilter] = useState<string>('ALL');

  // All Transactions Filter
  const [transactionTypeFilter, setTransactionTypeFilter] = useState<string>('ALL');

  // KPI Configuration Master States
  const [kpiSearch, setKpiSearch] = useState('');
  const [kpiCategoryFilter, setKpiCategoryFilter] = useState<string>('ALL');
  const [kpiMeasurementTypeFilter, setKpiMeasurementTypeFilter] = useState<string>('ALL');
  const [kpiStatusFilter, setKpiStatusFilter] = useState<string>('ALL');
  const [kpiPeriodFilter, setKpiPeriodFilter] = useState<string>('ALL');
  const [kpiSortBy, setKpiSortBy] = useState<'code' | 'name' | 'category' | 'target' | 'status' | 'updatedAt'>('code');
  const [kpiSortDir, setKpiSortDir] = useState<'asc' | 'desc'>('asc');

  const [showKPIModal, setShowKPIModal] = useState(false);
  const [editingKPI, setEditingKPI] = useState<KPIConfiguration | null>(null);
  const [isDuplicateKPI, setIsDuplicateKPI] = useState(false);
  const [viewingKPI, setViewingKPI] = useState<KPIConfiguration | null>(null);
  const [showKPIAuditModal, setShowKPIAuditModal] = useState(false);
  const [auditKPI, setAuditKPI] = useState<KPIConfiguration | null>(null);
  const [showKPIImportExportModal, setShowKPIImportExportModal] = useState(false);
  const [deletingKPI, setDeletingKPI] = useState<KPIConfiguration | null>(null);

  // Data Reset & Initialization States (10A)
  const [resetOption, setResetOption] = useState<'DELETE_ALL' | 'RESET_SAMPLE'>('RESET_SAMPLE');
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [tableCounts, setTableCounts] = useState<TableRecordCount>({
    projects: 0, tasks: 0, meetings: 0, members: 0, categories: 0,
    serviceRequests: 0, deliverables: 0, changeRequests: 0, requirementDocuments: 0,
    kpiConfigurations: 0, kpiResults: 0, notifications: 0, activityLogs: 0, checkIns: 0, checkOuts: 0,
    teamsSyncLogs: 0
  });

  useEffect(() => {
    if (activeTab === 'data-reset') {
      getTableCounts().then(counts => setTableCounts(counts));
    }
  }, [activeTab, getTableCounts]);

  // KPI CRUD Handlers
  const handleOpenAddKPI = () => {
    setEditingKPI(null);
    setIsDuplicateKPI(false);
    setShowKPIModal(true);
  };

  const handleOpenEditKPI = (kpi: KPIConfiguration) => {
    setEditingKPI(kpi);
    setIsDuplicateKPI(false);
    setShowKPIModal(true);
  };

  const handleOpenDuplicateKPI = (kpi: KPIConfiguration) => {
    setEditingKPI(kpi);
    setIsDuplicateKPI(true);
    setShowKPIModal(true);
  };

  const handleOpenViewKPI = (kpi: KPIConfiguration) => {
    setViewingKPI(kpi);
  };

  const handleOpenAuditKPI = (kpi: KPIConfiguration) => {
    setAuditKPI(kpi);
    setShowKPIAuditModal(true);
  };

  const handleSaveKPIModal = async (configData: Partial<KPIConfiguration>): Promise<boolean> => {
    if (editingKPI && !isDuplicateKPI) {
      const res = await updateKPIConfiguration(editingKPI.id, configData);
      if (res.success) {
        setSaveSuccessMsg(`KPI ${configData.kpiCode || editingKPI.kpiCode} berhasil diperbarui.`);
        setTimeout(() => setSaveSuccessMsg(null), 3500);
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
        return true;
      } else {
        alert(res.message || 'Gagal memperbarui KPI.');
        return false;
      }
    } else {
      const res = await createKPIConfiguration(configData);
      if (res.success) {
        setSaveSuccessMsg(`KPI baru [${res.config?.kpiCode}] berhasil ditambahkan.`);
        setTimeout(() => setSaveSuccessMsg(null), 3500);
        confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
        return true;
      } else {
        alert(res.message || 'Gagal membuat KPI.');
        return false;
      }
    }
  };

  const handleToggleKPIStatusAction = async (kpi: KPIConfiguration) => {
    await toggleKPIStatus(kpi.id);
    const newStatus = kpi.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setSaveSuccessMsg(`Status KPI [${kpi.kpiCode}] diubah menjadi ${newStatus}.`);
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  const handleConfirmDeleteKPI = async () => {
    if (!deletingKPI) return;
    const res = await deleteKPIConfiguration(deletingKPI.id);
    setDeletingKPI(null);
    setSaveSuccessMsg(res.message || 'KPI telah diproses.');
    setTimeout(() => setSaveSuccessMsg(null), 4000);
  };

  // Masked URL for display
  const maskedUrl = SUPABASE_URL 
    ? SUPABASE_URL.replace(/https:\/\/(.{4}).*(\.supabase\.co.*)/, 'https://$1****$2')
    : 'Not configured (Local Offline Mode)';

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      alert('Hanya Administrator atau Project Manager yang memiliki akses mengubah konfigurasi global.');
      return;
    }

    await updateSystemConfig({
      appName,
      tagline,
      language,
      timezone,
      currency,
      dateFormat,
      timeFormat,
    });

    setSaveSuccessMsg('Konfigurasi General berhasil disimpan.');
    setTimeout(() => setSaveSuccessMsg(null), 3500);
    confetti({ particleCount: 40, spread: 50, origin: { y: 0.8 } });
  };

  const handleSaveNotifications = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSystemConfig({
      morningReminderTime,
      eveningCheckoutTime,
      escalationEnabled,
    });

    setSaveSuccessMsg('Pengaturan notifikasi & jadwal berhasil disimpan.');
    setTimeout(() => setSaveSuccessMsg(null), 3500);
    confetti({ particleCount: 40, spread: 50, origin: { y: 0.8 } });
  };

  const handleRunTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await testConnection(supabaseUrlInput.trim() || undefined, supabaseKeyInput.trim() || undefined);
      setTestResult(res);
    } catch {
      setTestResult({
        success: false,
        latencyMs: 0,
        message: 'Gagal menjalankan connection test.',
        details: { urlValid: false, authReachable: false, dbQuerySuccess: false, rlsCheck: false }
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleApplySupabaseConfig = async () => {
    if (!supabaseUrlInput.trim() || !supabaseKeyInput.trim()) {
      alert('Mohon isi Supabase URL dan Anon Key.');
      return;
    }
    setIsTesting(true);
    const success = await saveSupabaseRuntimeConfig(supabaseUrlInput.trim(), supabaseKeyInput.trim());
    setIsTesting(false);
    if (success) {
      alert('Koneksi Supabase berhasil diverifikasi dan disimpan sebagai backend aktif!');
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
    } else {
      alert('Gagal menyambungkan ke Supabase dengan credentials yang dimasukkan. Periksa kembali URL & Key.');
    }
  };

  // Member CRUD handlers
  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !memberEmail.trim()) return;

    if (editingMember) {
      await updateMember(editingMember.id, {
        name: memberName.trim(),
        displayName: memberDisplayName.trim() || memberName.trim(),
        email: memberEmail.trim(),
        employeeCode: memberEmployeeCode.trim() || undefined,
        role: memberRole,
        status: memberStatus,
        department: memberDept.trim(),
        jobTitle: memberJobTitle.trim(),
        position: memberJobTitle.trim(),
        avatar: memberAvatar.trim(),
      });
      setSaveSuccessMsg(`Master User "${memberName}" berhasil diperbarui.`);
      setEditingMember(null);
    } else {
      await createMember({
        name: memberName.trim(),
        displayName: memberDisplayName.trim() || memberName.trim(),
        email: memberEmail.trim(),
        employeeCode: memberEmployeeCode.trim() || undefined,
        role: memberRole,
        status: memberStatus,
        department: memberDept.trim(),
        jobTitle: memberJobTitle.trim(),
        position: memberJobTitle.trim(),
        avatar: memberAvatar.trim(),
      });
      setSaveSuccessMsg(`Master User baru "${memberName}" berhasil ditambahkan.`);
      setShowAddMemberModal(false);
    }

    setMemberName('');
    setMemberDisplayName('');
    setMemberEmail('');
    setMemberEmployeeCode('');
    setMemberRole('member');
    setMemberStatus('ACTIVE');
    setTimeout(() => setSaveSuccessMsg(null), 3500);
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
  };

  const handleDeactivateMember = async (member: User) => {
    const activeTasks = tasks.filter(t => t.assigneeId === member.id && t.status !== 'DONE' && t.status !== 'CANCELLED' && !t.isArchived);
    const joinedProjects = projects.filter(p => p.members.some(m => m.userId === member.id));

    const confirmed = confirm(
      `Nonaktifkan member "${member.name}"?\n\n` +
      `Informasi Relasi Data:\n` +
      `• ${activeTasks.length} Active Tasks\n` +
      `• ${joinedProjects.length} Joined Projects\n\n` +
      `Catatan: Historical data & task log akan tetap dipertahankan (Soft Deactivation: status = INACTIVE).`
    );

    if (confirmed) {
      const result = await deactivateMember(member.id);
      if (!result.success) {
        alert(result.message);
      } else {
        setSaveSuccessMsg(result.message || 'Member dinonaktifkan.');
        setTimeout(() => setSaveSuccessMsg(null), 3500);
      }
    }
  };

  const handleOpenChangeRole = (member: User) => {
    setRoleChangingMember(member);
    setSelectedNewRole(member.role || 'member');
    setMemberActionError(null);
  };

  const handleConfirmChangeRole = async () => {
    if (!roleChangingMember) return;
    setIsSubmittingMemberAction(true);
    setMemberActionError(null);
    try {
      const res = await changeMemberRole(roleChangingMember.id, selectedNewRole);
      if (!res.success) {
        setMemberActionError(res.message || 'Gagal mengubah role member.');
      } else {
        setSaveSuccessMsg(res.message || 'Role member berhasil diperbarui.');
        setTimeout(() => setSaveSuccessMsg(null), 3500);
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
        setRoleChangingMember(null);
      }
    } catch (err: any) {
      setMemberActionError(err?.message || 'Gagal mengubah role member.');
    } finally {
      setIsSubmittingMemberAction(false);
    }
  };

  const handleOpenDeleteMember = (member: User) => {
    setDeletingMember(member);
    setMemberActionError(null);
  };

  const handleConfirmDeleteMember = async () => {
    if (!deletingMember) return;
    setIsSubmittingMemberAction(true);
    setMemberActionError(null);
    try {
      const res = await deleteMember(deletingMember.id);
      if (!res.success) {
        setMemberActionError(res.message || 'Gagal menghapus member.');
      } else {
        setSaveSuccessMsg(res.message || 'Member berhasil dihapus dari sistem.');
        setTimeout(() => setSaveSuccessMsg(null), 3500);
        setDeletingMember(null);
      }
    } catch (err: any) {
      setMemberActionError(err?.message || 'Gagal menghapus member.');
    } finally {
      setIsSubmittingMemberAction(false);
    }
  };

  const handleReactivateMember = async (member: User) => {
    await reactivateMember(member.id);
    setSaveSuccessMsg(`User "${member.name}" berhasil diaktifkan kembali (ACTIVE).`);
    setTimeout(() => setSaveSuccessMsg(null), 3500);
  };

  // Master Category Handlers (New Master Prompt Requirements)
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCatName('');
    setCatCode('');
    setCatDesc('');
    setCatStatus('ACTIVE');
    setCatDisplayOrder(categories.length + 1);
    setCatFormError(null);
    setShowCategoryModal(true);
  };

  const handleOpenEditCategory = (cat: ProjectCategory) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatCode(cat.code);
    setCatDesc(cat.description || '');
    setCatStatus(cat.status);
    setCatDisplayOrder(cat.displayOrder);
    setCatFormError(null);
    setShowCategoryModal(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatFormError(null);

    const trimmedName = catName.trim();
    const trimmedCode = catCode.trim().toUpperCase();

    if (!trimmedName) {
      setCatFormError('Category Name wajib diisi.');
      return;
    }
    if (!trimmedCode) {
      setCatFormError('Code wajib diisi.');
      return;
    }

    if (editingCategory) {
      const res = await updateCategory(editingCategory.id, {
        name: trimmedName,
        code: trimmedCode,
        description: catDesc.trim(),
        status: catStatus,
        displayOrder: Number(catDisplayOrder) || 1,
      });

      if (!res.success) {
        setCatFormError(res.message || 'Gagal memperbarui kategori.');
        return;
      }

      setSaveSuccessMsg(`Kategori "${trimmedName}" berhasil diperbarui.`);
    } else {
      const res = await createCategory({
        name: trimmedName,
        code: trimmedCode,
        description: catDesc.trim(),
        status: catStatus,
        displayOrder: Number(catDisplayOrder) || 1,
      });

      if (!res.success) {
        setCatFormError(res.message || 'Gagal membuat kategori.');
        return;
      }

      setSaveSuccessMsg(`Kategori baru "${trimmedName}" berhasil ditambahkan.`);
    }

    setShowCategoryModal(false);
    setTimeout(() => setSaveSuccessMsg(null), 3500);
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
  };

  const handleDeleteCategory = async (cat: ProjectCategory) => {
    const related = projects.filter(p => p.category === cat.name || p.category === cat.code);

    if (related.length > 0) {
      alert(
        `⛔ Tidak Dapat Dihapus:\n\n` +
        `Kategori "${cat.name}" (${cat.code}) saat ini sedang digunakan oleh ${related.length} project:\n` +
        related.map(p => `• ${p.name} (${p.code})`).join('\n') +
        `\n\nSaran: Nonaktifkan (Set Status Inactive) jika kategori ini sudah tidak ingin digunakan lagi.`
      );
      return;
    }

    const confirmed = confirm(`Hapus permanen Master Project Category "${cat.name}" (${cat.code})?`);
    if (confirmed) {
      const res = await deleteCategory(cat.id);
      if (!res.success) {
        alert(res.message);
      } else {
        setSaveSuccessMsg(`Kategori "${cat.name}" berhasil dihapus.`);
        setTimeout(() => setSaveSuccessMsg(null), 3500);
      }
    }
  };

  const handleToggleCategoryStatus = async (cat: ProjectCategory) => {
    await toggleCategoryStatus(cat.id);
    const newStatus = cat.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setSaveSuccessMsg(`Status kategori "${cat.name}" diubah menjadi ${newStatus}.`);
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  const handleArchiveProject = async (project: Project) => {
    const projectTasks = tasks.filter(t => t.projectId === project.id);
    const projectMeetings = meetings.filter(m => m.projectId === project.id);

    const confirmed = confirm(
      `Arsipkan Project "${project.name}" (${project.code})?\n\n` +
      `Data Terkait:\n` +
      `• ${projectTasks.length} Tasks\n` +
      `• ${projectMeetings.length} Meetings\n` +
      `• ${project.members.length} Members\n\n` +
      `Project akan dialihkan ke status 'archived' agar seluruh historical log tetap aman.`
    );

    if (confirmed) {
      await archiveProject(project.id);
      setSaveSuccessMsg(`Project ${project.name} berhasil diarsipkan.`);
      setTimeout(() => setSaveSuccessMsg(null), 3500);
    }
  };

  // Execute Data Reset (10A)
  const handleConfirmDeleteAllData = async (): Promise<DataResetSummary> => {
    const res = await resetDatabaseData('DELETE_ALL');
    const newCounts = await getTableCounts();
    setTableCounts(newCounts);
    setSaveSuccessMsg('Seluruh data operasional berhasil dihapus permanen (0 record).');
    setTimeout(() => setSaveSuccessMsg(null), 4000);
    return res.summary || {
      success: true,
      message: 'All data deleted',
      masterRecordsDeleted: 0,
      transactionRecordsDeleted: 0,
      historyRecordsDeleted: 0,
      integrationRecordsDeleted: 0,
      remainingBusinessData: 0,
      executedAt: new Date().toISOString()
    };
  };

  const handleResetWithSampleData = async () => {
    if (!isAdmin) {
      alert('Hanya Administrator yang memiliki wewenang untuk menjalankan Data Reset.');
      return;
    }

    if (confirm('Reset with Sample Data?\n\nTindakan ini akan menghapus data yang ada dan membuat dataset sampel enterprise untuk demonstrasi / pengujian.')) {
      setIsResetting(true);
      try {
        const res = await resetDatabaseData('RESET_SAMPLE');
        if (res.success) {
          setSaveSuccessMsg('Data berhasil diinisialisasi dengan Enterprise Sample Data (data_source = SAMPLE).');
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
          const newCounts = await getTableCounts();
          setTableCounts(newCounts);
        } else {
          alert(res.message);
        }
      } finally {
        setIsResetting(false);
      }
    }
  };

  // Export JSON Backup
  const handleExportDataBackup = () => {
    const backupData = {
      exportTimestamp: new Date().toISOString(),
      systemConfig,
      users,
      categories,
      projects,
      tasks,
      meetings,
      checkIns,
      checkOuts,
      notifications,
      auditLogs
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BeeAng_Database_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Microsoft Teams Handlers (Master Prompt Section 3, 27, 28, 29, 31)
  const handleTestTeamsConnection = async () => {
    setIsTestingTeams(true);
    try {
      const res = await testTeamsConnection();
      setTeamsTestResult(res);
      if (res.success) {
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      }
    } catch (e) {
      alert('Gagal melakukan test connection ke Microsoft Graph.');
    } finally {
      setIsTestingTeams(false);
    }
  };

  const handleManualTeamsSync = async () => {
    setIsSyncingTeamsManual(true);
    try {
      const res = await syncTeamsMeetings();
      setTeamsSyncSummaryModal(res);
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
    } catch (e) {
      alert('Gagal menyinkronkan data Microsoft Teams.');
    } finally {
      setIsSyncingTeamsManual(false);
    }
  };

  const handleSaveTeamsSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateTeamsConfig({
      syncMode: teamsSyncMode,
      importTeamsMeetings: teamsImportMeetings,
      importOutlookCalendar: teamsImportOutlook,
      syncMeetingUpdates: teamsSyncUpdates,
      syncCancellations: teamsSyncCancellations,
      syncParticipants: teamsSyncParticipants,
      defaultMeetingSource: teamsDefaultSource,
    });
    setSaveSuccessMsg('Konfigurasi Microsoft Teams Integration berhasil disimpan.');
    setTimeout(() => setSaveSuccessMsg(null), 3500);
  };

  const handleConfirmDisconnect = async () => {
    await disconnectTeams();
    setShowTeamsDisconnectModal(false);
    setSaveSuccessMsg('Microsoft Teams telah di-disconnect. Meeting historis tetap tersimpan.');
    setTimeout(() => setSaveSuccessMsg(null), 3500);
  };

  const handleConfirmConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamsConnectEmail.trim()) return;
    await connectTeams(teamsConnectEmail.trim());
    setShowTeamsConnectModal(false);
    confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 } });
    setSaveSuccessMsg(`Microsoft Teams berhasil terhubung dengan akun ${teamsConnectEmail.trim()}.`);
    setTimeout(() => setSaveSuccessMsg(null), 3500);
  };

  // Filtered KPI Configurations
  const filteredKPIs = kpiConfigurations.filter(k => {
    if (kpiStatusFilter !== 'ALL' && k.status !== kpiStatusFilter) return false;
    if (kpiCategoryFilter !== 'ALL' && k.category !== kpiCategoryFilter) return false;
    if (kpiMeasurementTypeFilter !== 'ALL' && k.measurementType !== kpiMeasurementTypeFilter) return false;
    if (kpiPeriodFilter !== 'ALL' && k.measurementPeriod !== kpiPeriodFilter) return false;
    if (kpiSearch.trim()) {
      const q = kpiSearch.toLowerCase();
      return (
        k.kpiCode.toLowerCase().includes(q) ||
        k.kpiName.toLowerCase().includes(q) ||
        (k.description || '').toLowerCase().includes(q) ||
        k.category.toLowerCase().includes(q)
      );
    }
    return true;
  }).sort((a, b) => {
    let comparison = 0;
    if (kpiSortBy === 'code') comparison = a.kpiCode.localeCompare(b.kpiCode);
    else if (kpiSortBy === 'name') comparison = a.kpiName.localeCompare(b.kpiName);
    else if (kpiSortBy === 'category') comparison = a.category.localeCompare(b.category);
    else if (kpiSortBy === 'target') comparison = (a.targetValue || 0) - (b.targetValue || 0);
    else if (kpiSortBy === 'status') comparison = a.status.localeCompare(b.status);
    else if (kpiSortBy === 'updatedAt') comparison = new Date(a.updatedAt || 0).getTime() - new Date(b.updatedAt || 0).getTime();
    return kpiSortDir === 'asc' ? comparison : -comparison;
  });

  // Filtered members
  const filteredMembers = users.filter(u => {
    if (memberRoleFilter !== 'ALL' && u.role !== memberRoleFilter) return false;
    if (memberStatusFilter !== 'ALL' && (u.status || 'ACTIVE') !== memberStatusFilter) return false;
    if (memberSearch.trim()) {
      const q = memberSearch.toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        (u.displayName || '').toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.employeeCode || '').toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q) ||
        (u.jobTitle || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Filtered categories (New Prompt Requirements)
  const filteredCategories = categories.filter(c => {
    if (categoryStatusFilter !== 'ALL' && c.status !== categoryStatusFilter) return false;
    if (categorySearch.trim()) {
      const q = categorySearch.toLowerCase();
      return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q);
    }
    return true;
  }).sort((a, b) => (a.displayOrder - b.displayOrder) || a.name.localeCompare(b.name));

  // Filtered projects
  const filteredProjects = projects.filter(p => {
    if (projectStatusFilter !== 'ALL' && p.status !== projectStatusFilter) return false;
    if (projectSearch.trim()) {
      const q = projectSearch.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    }
    return true;
  });

  // Filtered tasks
  const filteredTasks = tasks.filter(t => {
    if (taskStatusFilter !== 'ALL' && t.status !== taskStatusFilter) return false;
    if (taskProjectFilter !== 'ALL' && t.projectId !== taskProjectFilter) return false;
    if (taskSearch.trim()) {
      const q = taskSearch.toLowerCase();
      return t.title.toLowerCase().includes(q) || t.taskCode.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Settings className="w-6 h-6 text-amber-400" />
            <span>System Configuration & Master Data Management</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Pusat konfigurasi backend Supabase, preferensi sistem, CRUD Master Data, Project Categories, dan Data Reset & Initialization.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportDataBackup}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Export Backup (JSON)</span>
          </button>
          
          <span className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
            isAdmin ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' : 'bg-slate-850 text-slate-400 border-slate-700'
          }`}>
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Role: {(currentUser?.role || 'admin').replace('_', ' ').toUpperCase()}</span>
          </span>
        </div>
      </div>

      {saveSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-800 text-xs font-semibold">
        {[
          { id: 'database', label: 'Database & Supabase Connection', icon: Database },
          { id: 'kpi-sla', label: `KPI Configuration (${kpiConfigurations.length})`, icon: Activity },
          { id: 'integrations-teams', label: 'Microsoft Teams Integration', icon: Video },
          { id: 'general', label: 'General & Locale', icon: Globe },
          { id: 'notifications', label: 'Notification Settings', icon: Bell },
          { id: 'master-members', label: `Master Members (${users.length})`, icon: Users },
          { id: 'master-categories', label: `Project Category (${categories.length})`, icon: Tag },
          { id: 'master-projects', label: `Master Projects (${projects.length})`, icon: FolderKanban },
          { id: 'master-tasks', label: `Master Tasks (${tasks.length})`, icon: CheckSquare },
          { id: 'master-metadata', label: 'Status & Priority Meta', icon: Layers },
          { id: 'all-transactions', label: 'All Operational Records', icon: FileSpreadsheet },
          { id: 'data-reset', label: 'Data Reset & Initialization', icon: RotateCcw, isDanger: true },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ConfigTab)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-t-xl transition-all flex-shrink-0 ${
                isActive
                  ? tab.isDanger 
                    ? 'bg-rose-950/40 text-rose-400 border-t-2 border-rose-500'
                    : 'bg-slate-850 text-amber-400 border-t-2 border-amber-400'
                  : tab.isDanger
                    ? 'text-rose-400/80 hover:text-rose-300 hover:bg-rose-950/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? (tab.isDanger ? 'text-rose-400' : 'text-amber-400') : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: KPI CONFIGURATION (MASTER DATA) */}
      {activeTab === 'kpi-sla' && (
        <div className="space-y-6 animate-fade-in">
          {/* Main KPI Master Data Card */}
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-6">
            
            {/* Header with Title & Action Buttons */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div className="flex items-center gap-3.5">
                <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                      MASTER DATA MANAGEMENT
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold">
                      Dynamic Master v3
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white tracking-tight">
                    KPI Configuration & Measurement Registry
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Pusat konfigurasi Master KPI, target, threshold warning/critical, direction, dan formula tanpa hardcode.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setShowKPIImportExportModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>Import / Export</span>
                </button>

                {isAdmin && (
                  <button
                    onClick={handleOpenAddKPI}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-lg shadow-amber-500/20"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add KPI Configuration</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                <span className="text-slate-500 text-[10px] font-mono uppercase block">Total KPI Master</span>
                <span className="text-lg font-bold text-white font-mono mt-0.5 block">{kpiConfigurations.length}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                <span className="text-emerald-400 text-[10px] font-mono uppercase block">Active KPIs</span>
                <span className="text-lg font-bold text-emerald-400 font-mono mt-0.5 block">
                  {kpiConfigurations.filter(k => k.status === 'ACTIVE').length}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                <span className="text-amber-300 text-[10px] font-mono uppercase block">Duration Based</span>
                <span className="text-lg font-bold text-amber-300 font-mono mt-0.5 block">
                  {kpiConfigurations.filter(k => k.measurementType === 'Duration').length}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                <span className="text-cyan-400 text-[10px] font-mono uppercase block">Percentage Based</span>
                <span className="text-lg font-bold text-cyan-400 font-mono mt-0.5 block">
                  {kpiConfigurations.filter(k => k.measurementType === 'Percentage').length}
                </span>
              </div>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="p-4 rounded-2xl bg-slate-850/60 border border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                {/* Search */}
                <div className="lg:col-span-2 relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={kpiSearch}
                    onChange={e => setKpiSearch(e.target.value)}
                    placeholder="Search KPI Code, Name, or Desc..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white text-xs placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                {/* Category Filter */}
                <div>
                  <select
                    value={kpiCategoryFilter}
                    onChange={e => setKpiCategoryFilter(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  >
                    <option value="ALL">All Categories</option>
                    {Array.from(new Set(kpiConfigurations.map(k => k.category))).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Measurement Type Filter */}
                <div>
                  <select
                    value={kpiMeasurementTypeFilter}
                    onChange={e => setKpiMeasurementTypeFilter(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  >
                    <option value="ALL">All Types</option>
                    <option value="Percentage">Percentage</option>
                    <option value="Duration">Duration</option>
                    <option value="Number">Number</option>
                    <option value="Count">Count</option>
                    <option value="Average">Average</option>
                    <option value="Score">Score</option>
                  </select>
                </div>

                {/* Status Filter */}
                <div>
                  <select
                    value={kpiStatusFilter}
                    onChange={e => setKpiStatusFilter(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none font-semibold"
                  >
                    <option value="ALL">All Status</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>

                {/* Sort By */}
                <div>
                  <select
                    value={`${kpiSortBy}-${kpiSortDir}`}
                    onChange={e => {
                      const [field, dir] = e.target.value.split('-');
                      setKpiSortBy(field as any);
                      setKpiSortDir(dir as any);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none font-mono"
                  >
                    <option value="code-asc">Sort: Code (A-Z)</option>
                    <option value="name-asc">Sort: Name (A-Z)</option>
                    <option value="category-asc">Sort: Category</option>
                    <option value="target-desc">Sort: Target (High-Low)</option>
                    <option value="status-asc">Sort: Status</option>
                    <option value="updatedAt-desc">Sort: Recently Updated</option>
                  </select>
                </div>
              </div>
            </div>

            {/* KPI Master Table */}
            <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-850 text-slate-400 font-semibold border-b border-slate-800 font-mono text-[11px]">
                    <tr>
                      <th className="p-3.5">KPI Code</th>
                      <th className="p-3.5">KPI Name</th>
                      <th className="p-3.5">Category</th>
                      <th className="p-3.5">Measurement</th>
                      <th className="p-3.5 text-center">Target (Good)</th>
                      <th className="p-3.5 text-center">Warning</th>
                      <th className="p-3.5 text-center">Critical</th>
                      <th className="p-3.5">Period</th>
                      <th className="p-3.5 text-center">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850">
                    {filteredKPIs.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="p-8 text-center text-slate-500">
                          Tidak ada konfigurasi KPI yang cocok dengan filter pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredKPIs.map(kpi => (
                        <tr key={kpi.id} className="hover:bg-slate-900/60 transition-colors">
                          {/* KPI Code */}
                          <td className="p-3.5">
                            <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 font-mono font-bold text-xs border border-amber-500/30">
                              {kpi.kpiCode}
                            </span>
                            <div className="text-[10px] text-slate-500 font-mono mt-1">v{kpi.version || 1}</div>
                          </td>

                          {/* KPI Name & Description */}
                          <td className="p-3.5 max-w-xs">
                            <div className="font-bold text-white">{kpi.kpiName}</div>
                            <div className="text-[11px] text-slate-400 truncate max-w-xs">{kpi.description}</div>
                          </td>

                          {/* Category */}
                          <td className="p-3.5">
                            <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[11px] font-medium">
                              {kpi.category}
                            </span>
                            {kpi.subCategory && (
                              <div className="text-[10px] text-slate-500 mt-0.5">{kpi.subCategory}</div>
                            )}
                          </td>

                          {/* Measurement & Direction */}
                          <td className="p-3.5 font-mono text-[11px]">
                            <div className="text-slate-200 font-semibold">{kpi.unit || kpi.measurementType}</div>
                            <div className={`text-[10px] ${
                              kpi.direction === 'HIGHER_IS_BETTER' ? 'text-emerald-400' :
                              kpi.direction === 'LOWER_IS_BETTER' ? 'text-cyan-400' : 'text-violet-400'
                            }`}>
                              {kpi.direction === 'HIGHER_IS_BETTER' ? '↑ Higher Better' :
                               kpi.direction === 'LOWER_IS_BETTER' ? '↓ Lower Better' : '= Equal Better'}
                            </div>
                          </td>

                          {/* Target Value */}
                          <td className="p-3.5 text-center font-mono font-bold text-emerald-400">
                            <span className="px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20">
                              {kpi.targetOperator} {kpi.targetValue}{kpi.unit === '%' ? '%' : ''}
                            </span>
                          </td>

                          {/* Warning Value */}
                          <td className="p-3.5 text-center font-mono text-amber-300">
                            <span className="px-2 py-1 rounded-md bg-amber-500/10 border border-amber-500/20">
                              {kpi.warningOperator} {kpi.warningValue}{kpi.unit === '%' ? '%' : ''}
                            </span>
                          </td>

                          {/* Critical Value */}
                          <td className="p-3.5 text-center font-mono text-rose-400">
                            <span className="px-2 py-1 rounded-md bg-rose-500/10 border border-rose-500/20">
                              {kpi.criticalOperator} {kpi.criticalValue}{kpi.unit === '%' ? '%' : ''}
                            </span>
                          </td>

                          {/* Period */}
                          <td className="p-3.5 text-slate-300 font-mono text-[11px]">
                            {kpi.measurementPeriod}
                          </td>

                          {/* Status */}
                          <td className="p-3.5 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border ${
                              kpi.status === 'ACTIVE' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' :
                              kpi.status === 'INACTIVE' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' :
                              'bg-purple-500/15 text-purple-300 border-purple-500/30'
                            }`}>
                              {kpi.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {/* View */}
                              <button
                                onClick={() => handleOpenViewKPI(kpi)}
                                title="View Details & Simulation"
                                className="p-1.5 text-slate-400 hover:text-cyan-300 rounded-lg hover:bg-slate-800 transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Edit (Admin only) */}
                              {isAdmin && (
                                <button
                                  onClick={() => handleOpenEditKPI(kpi)}
                                  title="Edit KPI Configuration"
                                  className="p-1.5 text-slate-400 hover:text-amber-300 rounded-lg hover:bg-slate-800 transition-colors"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Duplicate */}
                              {isAdmin && (
                                <button
                                  onClick={() => handleOpenDuplicateKPI(kpi)}
                                  title="Duplicate KPI"
                                  className="p-1.5 text-slate-400 hover:text-indigo-300 rounded-lg hover:bg-slate-800 transition-colors"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Activate / Deactivate */}
                              {isAdmin && (
                                <button
                                  onClick={() => handleToggleKPIStatusAction(kpi)}
                                  title={kpi.status === 'ACTIVE' ? 'Deactivate KPI' : 'Activate KPI'}
                                  className={`p-1.5 rounded-lg hover:bg-slate-800 transition-colors ${
                                    kpi.status === 'ACTIVE' ? 'text-emerald-400 hover:text-amber-400' : 'text-amber-400 hover:text-emerald-400'
                                  }`}
                                >
                                  <Power className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Audit Log */}
                              <button
                                onClick={() => handleOpenAuditKPI(kpi)}
                                title="View Audit Trail History"
                                className="p-1.5 text-slate-400 hover:text-purple-300 rounded-lg hover:bg-slate-800 transition-colors"
                              >
                                <History className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete (Safety check) */}
                              {isAdmin && (
                                <button
                                  onClick={() => setDeletingKPI(kpi)}
                                  title="Delete or Archive KPI"
                                  className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Business Working Calendar & SLA Policy Section */}
            <div className="p-5 rounded-2xl bg-slate-850/60 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <span>Business Working Calendar Schedule & SLA Rules</span>
                </h3>
                <span className="text-[11px] font-mono text-emerald-400">Monday – Friday, 08:00 – 17:00</span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Standard Working Hours:</span>
                    <strong className="text-amber-400 font-mono">08:00 – 17:00 (9.0 Hours / Day)</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Weekend Exclusion:</span>
                    <strong className="text-emerald-400">Saturday & Sunday (Excluded from SLA)</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Timezone Engine:</span>
                    <strong className="text-white font-mono">Asia/Jakarta (WIB)</strong>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <span className="text-slate-400 block font-semibold">Configured National Holidays (2026):</span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      { date: '2026-01-01', name: 'Tahun Baru' },
                      { date: '2026-03-20', name: 'Idul Fitri' },
                      { date: '2026-05-01', name: 'Hari Buruh' },
                      { date: '2026-08-17', name: 'HUT RI Ke-81' },
                      { date: '2026-12-25', name: 'Hari Natal' }
                    ].map(h => (
                      <span key={h.date} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono">
                        {h.date}: {h.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB 1: DATABASE CONNECTION */}
      {activeTab === 'database' && (
        <div className="space-y-6 animate-fade-in">
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <Database className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                    DATABASE BACKEND CONNECTION
                  </span>
                  <h2 className="text-lg font-bold text-white">
                    Supabase PostgreSQL Single Source of Truth
                  </h2>
                </div>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-3">
                <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2 border ${
                  connectionStatus === 'CONNECTED' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40' :
                  connectionStatus === 'SLOW' ? 'bg-amber-500/15 text-amber-300 border-amber-500/40' :
                  'bg-slate-800 text-slate-300 border-slate-700'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${
                    connectionStatus === 'CONNECTED' ? 'bg-emerald-400 animate-pulse' :
                    connectionStatus === 'SLOW' ? 'bg-amber-400' : 'bg-slate-400'
                  }`}></span>
                  <span>{connectionStatus === 'CONNECTED' ? 'Connected (PostgreSQL Cloud)' : connectionStatus === 'SLOW' ? 'Connected (Slow)' : 'Local State Mode'}</span>
                </div>
              </div>
            </div>

            {/* Diagnostic Metrics Matrix */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[11px] font-mono uppercase">Database Engine</span>
                <span className="text-sm font-bold text-white mt-1 block">PostgreSQL (Supabase)</span>
                <span className="text-[10px] text-slate-400">RLS & pg_cron enabled</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[11px] font-mono uppercase">Target Project</span>
                <span className="text-xs font-mono font-semibold text-slate-200 mt-1 block truncate">
                  {maskedUrl}
                </span>
                <span className="text-[10px] text-emerald-400">REST API v1 Ready</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[11px] font-mono uppercase">Connection Latency</span>
                <span className={`text-sm font-mono font-bold mt-1 block ${
                  connectionLatency < 200 ? 'text-emerald-400' : connectionLatency < 500 ? 'text-amber-400' : 'text-slate-400'
                }`}>
                  {connectionLatency > 0 ? `${connectionLatency} ms` : 'Offline / Standby'}
                </span>
                <span className="text-[10px] text-slate-400">WebSocket Realtime Active</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[11px] font-mono uppercase">Last Data Sync</span>
                <span className="text-xs font-mono font-semibold text-slate-200 mt-1 block">
                  {lastSyncedAt ? lastSyncedAt.toLocaleTimeString('id-ID') : 'Never'}
                </span>
                <span className="text-[10px] text-slate-400">Bi-directional Reactive</span>
              </div>
            </div>

            {/* Connection Credentials Config Box */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-200 uppercase tracking-wider text-[11px] font-mono flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Supabase Project Credentials:</span>
                </span>
                <span className="text-[10px] text-slate-400">Stored locally in Secure Storage</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Supabase Endpoint URL:</label>
                  <input
                    type="text"
                    placeholder="https://xyzcompany.supabase.co"
                    value={supabaseUrlInput}
                    onChange={(e) => setSupabaseUrlInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Supabase Anon Public Key:</label>
                  <input
                    type="password"
                    placeholder="sb_publishable_..."
                    value={supabaseKeyInput}
                    onChange={(e) => setSupabaseKeyInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRunTestConnection}
                    disabled={isTesting}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-white font-semibold text-xs border border-slate-700 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isTesting ? 'Testing probe...' : 'Test Connection'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => syncAllData()}
                    disabled={isSyncing}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 font-semibold text-xs border border-slate-700 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-sky-400 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
                  </button>
                </div>

                {isAdmin && supabaseUrlInput && (
                  <button
                    type="button"
                    onClick={handleApplySupabaseConfig}
                    disabled={isTesting}
                    className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20 disabled:opacity-50"
                  >
                    Simpan & Terapkan Koneksi
                  </button>
                )}
              </div>

              {/* Probe Result Box */}
              {testResult && (
                <div className={`mt-3 p-3 rounded-xl border text-xs ${
                  testResult.success 
                    ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300' 
                    : 'bg-rose-950/20 border-rose-500/30 text-rose-300'
                }`}>
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1.5">
                      {testResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                      <span>{testResult.message}</span>
                    </span>
                    <span className="font-mono text-[11px]">{testResult.latencyMs} ms</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-800 text-[11px] font-mono">
                    <div>Auth Reachable: {testResult.details.authReachable ? '✓ Yes' : '✕ Unreachable'}</div>
                    <div>Database Query: {testResult.details.dbQuerySuccess ? '✓ Passed' : '✕ Failed'}</div>
                    <div>RLS Check: {testResult.details.rlsCheck ? '✓ Valid' : '✕ Policy Error'}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1B: MICROSOFT TEAMS & OUTLOOK INTEGRATION (Master Prompt) */}
      {activeTab === 'integrations-teams' && (
        <div className="space-y-6 animate-fade-in">
          {/* Main Integration Banner */}
          <div className="p-6 rounded-2xl glass-panel border border-purple-500/30 bg-purple-950/10 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-purple-600/20 text-purple-400 border border-purple-500/40">
                  <Video className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-purple-400">
                    MICROSOFT GRAPH & TEAMS INTEGRATION
                  </span>
                  <h2 className="text-lg font-bold text-white">
                    Microsoft Teams & Outlook Calendar Synchronization
                  </h2>
                </div>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-2">
                <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2 border ${
                  teamsConfig.status === 'CONNECTED' 
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40' 
                    : 'bg-rose-500/15 text-rose-400 border-rose-500/40'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${
                    teamsConfig.status === 'CONNECTED' ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
                  }`}></span>
                  <span>{teamsConfig.status === 'CONNECTED' ? '🟢 Connected' : '🔴 Disconnected'}</span>
                </div>
              </div>
            </div>

            {/* Diagnostic Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[11px] font-mono uppercase">Microsoft Account</span>
                <span className="text-xs font-bold text-white mt-1 block truncate">
                  {teamsConfig.accountEmail || 'Belum terhubung'}
                </span>
                <span className="text-[10px] text-slate-400 truncate">{teamsConfig.accountDisplayName || 'Entra ID User'}</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[11px] font-mono uppercase">Tenant ID</span>
                <span className="text-xs font-mono font-semibold text-purple-300 mt-1 block">
                  {teamsConfig.tenantMasked || '72f9****-****-2d7cd011db47'}
                </span>
                <span className="text-[10px] text-emerald-400">Enterprise Verified</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[11px] font-mono uppercase">Last Successful Sync</span>
                <span className="text-xs font-mono font-semibold text-slate-200 mt-1 block">
                  {teamsConfig.lastSyncAt ? new Date(teamsConfig.lastSyncAt).toLocaleString('id-ID') : 'Never'}
                </span>
                <span className="text-[10px] text-slate-400">Status: {teamsConfig.lastSyncStatus}</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[11px] font-mono uppercase">Sync Strategy</span>
                <span className="text-sm font-bold text-amber-400 mt-1 block">
                  {teamsConfig.syncMode === 'AUTOMATIC' ? 'Automatic (15 Min)' : 'Manual Sync'}
                </span>
                <span className="text-[10px] text-slate-400">Webhook + Cron Fallback</span>
              </div>
            </div>

            {/* Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestTeamsConnection}
                  disabled={isTestingTeams}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-white font-semibold text-xs border border-slate-700 flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isTestingTeams ? 'Diagnosing Graph API...' : 'Test Connection'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleManualTeamsSync}
                  disabled={isSyncingTeamsManual || teamsConfig.status !== 'CONNECTED'}
                  className="px-4 py-2 rounded-xl bg-purple-900/40 hover:bg-purple-900/60 text-purple-300 font-semibold text-xs border border-purple-500/40 flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-purple-400 ${isSyncingTeamsManual ? 'animate-spin' : ''}`} />
                  <span>{isSyncingTeamsManual ? 'Syncing...' : 'Sync Now'}</span>
                </button>
              </div>

              <div>
                {teamsConfig.status === 'CONNECTED' ? (
                  <button
                    type="button"
                    onClick={() => setShowTeamsDisconnectModal(true)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 font-semibold text-xs border border-slate-700 hover:border-rose-500/50 transition-colors"
                  >
                    Disconnect Microsoft Teams
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowTeamsConnectModal(true)}
                    className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/30 flex items-center gap-1.5"
                  >
                    <Video className="w-4 h-4" />
                    <span>Connect Microsoft Teams</span>
                  </button>
                )}
              </div>
            </div>

            {/* Test Connection Diagnostic Result Box (Health Matrix - Rule 25) */}
            {teamsTestResult && (
              <div className="p-4 rounded-xl bg-slate-900 border border-purple-500/30 space-y-3 text-xs animate-fade-in">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                      teamsTestResult.statusLabel === 'READY TO IMPORT'
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                    }`}>
                      {teamsTestResult.statusLabel === 'READY TO IMPORT' ? '🟢 READY TO IMPORT' : '🔴 NOT AVAILABLE'}
                    </span>
                    <span className="text-white font-bold">Integration Health Check</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">{teamsTestResult.latencyMs} ms latency</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 font-mono text-[11px]">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">Microsoft Account</span>
                    <span className={teamsTestResult.checks.authentication ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                      {teamsTestResult.checks.authentication ? '✓ Active' : '✕ Disconnected'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">OAuth Token</span>
                    <span className={teamsTestResult.checks.oauthToken ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                      {teamsTestResult.checks.oauthToken ? '✓ Valid' : '✕ Missing/Expired'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">Graph API Access</span>
                    <span className={teamsTestResult.checks.graphApiAccess ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                      {teamsTestResult.checks.graphApiAccess ? '✓ Reachable' : '✕ Unreachable'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">Calendar Access</span>
                    <span className={teamsTestResult.checks.calendarAccess ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                      {teamsTestResult.checks.calendarAccess ? '✓ Granted' : '✕ Denied'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">Teams Meeting Access</span>
                    <span className={teamsTestResult.checks.onlineMeetingsAccess ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                      {teamsTestResult.checks.onlineMeetingsAccess ? '✓ Granted' : '✕ Denied'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">Supabase Sync</span>
                    <span className={teamsTestResult.checks.supabaseSync ? "text-emerald-400 font-bold" : "text-slate-400 font-bold"}>
                      {teamsTestResult.checks.supabaseSync ? '✓ Active' : '○ Standby'}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-300 whitespace-pre-line border-t border-slate-800 pt-2 font-sans leading-relaxed">
                  {teamsTestResult.message}
                </p>
              </div>
            )}
          </div>

          {/* Sync Behavior & Scope Settings Form */}
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-5">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2 border-b border-slate-800 pb-3">
              <Settings className="w-4 h-4 text-amber-400" />
              <span>Synchronization Behavior & Scope Rules</span>
            </h3>

            <form onSubmit={handleSaveTeamsSettings} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Sync Mode</label>
                  <select
                    value={teamsSyncMode}
                    onChange={(e) => setTeamsSyncMode(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="AUTOMATIC">Automatic (Scheduled Every 15 Mins + Realtime Webhook)</option>
                    <option value="MANUAL">Manual Only (Sync On-Demand)</option>
                  </select>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Mode automatic menjalankan sinkronisasi latar belakang tanpa memblokir interaksi user.
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Default Meeting Source</label>
                  <select
                    value={teamsDefaultSource}
                    onChange={(e) => setTeamsDefaultSource(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="MICROSOFT_TEAMS">Microsoft Teams (Auto Online Join Link)</option>
                    <option value="INTERNAL">Internal Meeting (Offline Room Only)</option>
                  </select>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Menentukan default jenis meeting ketika membuat jadwal baru.
                  </span>
                </div>
              </div>

              {/* Meeting Import Checkboxes (Master Prompt Section 3) */}
              <div className="space-y-2.5 p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="font-bold text-slate-200 block text-[11px] font-mono uppercase mb-1">
                  Meeting Import & Synchronization Features:
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={teamsImportMeetings}
                      onChange={(e) => setTeamsImportMeetings(e.target.checked)}
                      className="w-4 h-4 accent-purple-500 rounded"
                    />
                    <span>Import Teams Meetings</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={teamsImportOutlook}
                      onChange={(e) => setTeamsImportOutlook(e.target.checked)}
                      className="w-4 h-4 accent-purple-500 rounded"
                    />
                    <span>Import Outlook Calendar Meetings</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={teamsSyncUpdates}
                      onChange={(e) => setTeamsSyncUpdates(e.target.checked)}
                      className="w-4 h-4 accent-purple-500 rounded"
                    />
                    <span>Sync Meeting Updates (Title, Time, Notes)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={teamsSyncCancellations}
                      onChange={(e) => setTeamsSyncCancellations(e.target.checked)}
                      className="w-4 h-4 accent-purple-500 rounded"
                    />
                    <span>Sync Meeting Cancellations (Keep Historic Log)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-slate-200 sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={teamsSyncParticipants}
                      onChange={(e) => setTeamsSyncParticipants(e.target.checked)}
                      className="w-4 h-4 accent-purple-500 rounded"
                    />
                    <span>Sync & Reconcile Participants (Auto-match with Internal Members by Email)</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20"
                >
                  Simpan Pengaturan Integrasi
                </button>
              </div>
            </form>
          </div>

          {/* Sync History Audit Logs (Section 28) */}
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                  <Clock className="w-4 h-4 text-purple-400" />
                  <span>Microsoft Teams Sync History</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Audit log riwayat sinkronisasi otomatis, manual, dan webhook event.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-purple-400 px-2 py-0.5 rounded bg-purple-500/10">
                {teamsSyncLogs.length} Records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400 uppercase">
                    <th className="py-2.5 px-3">Date & Time</th>
                    <th className="py-2.5 px-3">User</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Created</th>
                    <th className="py-2.5 px-3">Updated</th>
                    <th className="py-2.5 px-3">Cancelled</th>
                    <th className="py-2.5 px-3">Failed</th>
                    <th className="py-2.5 px-3">Duration</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {teamsSyncLogs.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-6 text-center text-slate-400 text-xs">
                        Belum ada aktivitas sinkronisasi tercatat.
                      </td>
                    </tr>
                  ) : (
                    teamsSyncLogs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-850/50">
                        <td className="py-2.5 px-3 font-mono text-slate-300 whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleString('id-ID')}
                        </td>
                        <td className="py-2.5 px-3 text-slate-200 font-semibold">{log.userName}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-purple-300">
                          {log.action}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-emerald-400 font-semibold">+{log.createdCount}</td>
                        <td className="py-2.5 px-3 font-mono text-sky-400 font-semibold">~{log.updatedCount}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-400">{log.cancelledCount}</td>
                        <td className="py-2.5 px-3 font-mono text-rose-400 font-semibold">{log.failedCount}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-400">{log.durationMs} ms</td>
                        <td className="py-2.5 px-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono ${
                            log.status === 'SUCCESS' ? 'bg-emerald-500/20 text-emerald-400' :
                            log.status === 'WARNING' ? 'bg-amber-500/20 text-amber-300' :
                            'bg-rose-500/20 text-rose-400'
                          }`}>
                            {log.status === 'SUCCESS' ? '🟢 Success' : log.status === 'WARNING' ? '🟡 Warning' : '🔴 Failed'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Admin Configuration & Architecture Guide (Master Prompt Section 31) */}
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Key className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Administrator Microsoft Entra ID & Graph API Configuration Guide
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-amber-400 font-bold font-mono block">STEP 1 — Register App di Entra ID</span>
                <p className="text-[11px] text-slate-400">
                  Buka Azure Portal &gt; Microsoft Entra ID &gt; App Registrations &gt; New Registration. Beri nama <strong>BeeAng Project Command Center</strong>.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-amber-400 font-bold font-mono block">STEP 2 — Configure Redirect URI</span>
                <p className="text-[11px] text-slate-400">
                  Tambahkan Web Redirect URI: <code className="bg-slate-950 px-1 py-0.5 rounded text-purple-300">https://your-domain.com/auth/microsoft/callback</code>
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-amber-400 font-bold font-mono block">STEP 3 — Configure Delegated Scopes</span>
                <p className="text-[11px] text-slate-400">
                  Gunakan Least-Privilege Scopes: <code className="text-emerald-300">OnlineMeetings.ReadWrite</code>, <code className="text-emerald-300">Calendars.ReadWrite</code>, <code className="text-emerald-300">User.Read</code>, <code className="text-emerald-300">offline_access</code>.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-amber-400 font-bold font-mono block">STEP 4 — Zero Secret in Browser Architecture</span>
                <p className="text-[11px] text-slate-400">
                  Client Secret dan Refresh Tokens dikelola 100% oleh <strong>Supabase Edge Functions</strong> di backend. Tidak ada credential yang diekspos ke client browser.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-amber-400 font-bold font-mono block">STEP 5 — Supabase Edge Functions</span>
                <p className="text-[11px] text-slate-400">
                  Backend handler tersedia pada direktori <code className="text-sky-300">supabase/functions/</code>: <code className="text-xs">microsoft-auth, microsoft-callback, microsoft-sync, microsoft-webhook, microsoft-disconnect</code>.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-amber-400 font-bold font-mono block">STEP 6 — Webhook & Scheduled Fallback</span>
                <p className="text-[11px] text-slate-400">
                  Change notifications webhook sebagai jalur utama real-time, dilengkapi scheduled sync (15 menit) sebagai safety net bila terjadi missed notifications.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GENERAL & LOCALIZATION */}
      {activeTab === 'general' && (
        <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-amber-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                General & Localization Configuration
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">Default: Asia/Jakarta • IDR • DD/MM/YYYY</span>
          </div>

          <form onSubmit={handleSaveGeneral} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Application Name</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">System Tagline</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400 disabled:opacity-60"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Timezone</label>
                <select
                  disabled={!isAdmin}
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none disabled:opacity-60"
                >
                  <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                  <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                  <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                  <option value="UTC">UTC (Universal)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Language</label>
                <select
                  disabled={!isAdmin}
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none disabled:opacity-60"
                >
                  <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                  <option value="English">English (US)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Currency</label>
                <select
                  disabled={!isAdmin}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none disabled:opacity-60"
                >
                  <option value="IDR">IDR (Rp)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="SGD">SGD (S$)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Date / Time Format</label>
                <select
                  disabled={!isAdmin}
                  value={dateFormat}
                  onChange={(e) => setDateFormat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none disabled:opacity-60"
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY (24 Hour)</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY (12 Hour)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                type="submit"
                disabled={!isAdmin}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 disabled:opacity-50"
              >
                Save General Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: NOTIFICATIONS & AUTOMATION TIMERS */}
      {activeTab === 'notifications' && (
        <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Notification & Daily Automation Engine Settings
              </h2>
            </div>
          </div>

          <form onSubmit={handleSaveNotifications} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <label className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-slate-200">Daily Morning Briefing</span>
                <input
                  type="checkbox"
                  checked={dailyReminder}
                  onChange={(e) => setDailyReminder(e.target.checked)}
                  className="w-4 h-4 accent-amber-400"
                />
              </label>

              <label className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-slate-200">Deadline Warning (H-3/H-1)</span>
                <input
                  type="checkbox"
                  checked={deadlineWarning}
                  onChange={(e) => setDeadlineWarning(e.target.checked)}
                  className="w-4 h-4 accent-amber-400"
                />
              </label>

              <label className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-slate-200">Overdue Escalation</span>
                <input
                  type="checkbox"
                  checked={overdueWarning}
                  onChange={(e) => setOverdueWarning(e.target.checked)}
                  className="w-4 h-4 accent-amber-400"
                />
              </label>

              <label className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-slate-200">Meeting Reminders</span>
                <input
                  type="checkbox"
                  checked={meetingReminder}
                  onChange={(e) => setMeetingReminder(e.target.checked)}
                  className="w-4 h-4 accent-amber-400"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Morning Reminder Time (WIB):</label>
                <input
                  type="time"
                  value={morningReminderTime}
                  onChange={(e) => setMorningReminderTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Evening Check-Out Time (WIB):</label>
                <input
                  type="time"
                  value={eveningCheckoutTime}
                  onChange={(e) => setEveningCheckoutTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Escalation Engine Status:</label>
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="checkbox"
                    id="esc-toggle"
                    checked={escalationEnabled}
                    onChange={(e) => setEscalationEnabled(e.target.checked)}
                    className="w-4 h-4 accent-amber-400"
                  />
                  <label htmlFor="esc-toggle" className="text-xs text-slate-300 font-semibold cursor-pointer">
                    {escalationEnabled ? 'Active (Day 1 s/d Day 5+)' : 'Disabled'}
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20"
              >
                Save Notification Preferences
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: MASTER MEMBER CRUD */}
      {activeTab === 'master-members' && (
        <div className="space-y-4 animate-fade-in">
          <div className="p-4 rounded-2xl glass-panel border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari nama, email, employee code, jabatan..."
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 w-64"
                />
              </div>

              <select
                value={memberRoleFilter}
                onChange={(e) => setMemberRoleFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none"
              >
                <option value="ALL">All Roles</option>
                <option value="admin">Admin</option>
                <option value="project_manager">Project Manager</option>
                <option value="member">Member</option>
                <option value="stakeholder">Stakeholder</option>
              </select>

              <select
                value={memberStatusFilter}
                onChange={(e) => setMemberStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="PENDING">PENDING</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            </div>

            {isAdmin && (
              <button
                onClick={() => {
                  setEditingMember(null);
                  setMemberName('');
                  setMemberDisplayName('');
                  setMemberEmail('');
                  setMemberEmployeeCode('');
                  setMemberRole('member');
                  setMemberStatus('ACTIVE');
                  setMemberDept('Digital Transformation');
                  setMemberJobTitle('Senior Specialist');
                  setShowAddMemberModal(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Master User</span>
              </button>
            )}
          </div>

          <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-3.5 pl-5">Master User</th>
                    <th className="p-3.5">Email & Code</th>
                    <th className="p-3.5">Role</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Department & Position</th>
                    <th className="p-3.5">Workload</th>
                    <th className="p-3.5 text-right pr-5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {filteredMembers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        Tidak ada user ditemukan sesuai kriteria filter.
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map(member => {
                      const memberTasks = tasks.filter(t => 
                        (t.assigneeId === member.id || (Array.isArray(t.assigneeIds) && t.assigneeIds.includes(member.id))) && 
                        t.status !== 'DONE' && 
                        !t.isArchived
                      );
                      const memberProjects = projects.filter(p => p.managerId === member.id || (p.members || []).some(m => m.userId === member.id));

                      return (
                        <tr key={member.id} className="hover:bg-slate-850/40 transition-colors">
                          <td className="p-3.5 pl-5">
                            <div className="flex items-center gap-2.5">
                              <img 
                                src={member.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'} 
                                alt={member.name} 
                                className="w-8 h-8 rounded-xl object-cover border border-slate-700" 
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';
                                }}
                              />
                              <div>
                                <div className="font-bold text-white flex items-center gap-1.5">
                                  <span>{member.name}</span>
                                  {member.displayName && member.displayName !== member.name && (
                                    <span className="text-[10px] text-slate-400 font-normal">({member.displayName})</span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono">{member.id.substring(0, 13)}...</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3.5">
                            <div className="font-mono text-slate-300">{member.email}</div>
                            <div className="text-[10px] font-mono text-amber-400">{member.employeeCode || '-'}</div>
                          </td>
                          <td className="p-3.5">
                            <div className="flex items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] uppercase border ${
                                member.role === 'admin' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' :
                                member.role === 'project_manager' ? 'bg-sky-500/20 text-sky-400 border-sky-500/30' :
                                'bg-slate-800 text-slate-300 border-slate-700'
                              }`}>
                                {member.role.replace('_', ' ')}
                              </span>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenChangeRole(member)}
                                  title="Ubah Role Member (Admin / PM / Member)"
                                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-amber-300 transition-colors"
                                >
                                  <ShieldCheck className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="p-3.5">
                            <span className={`px-2 py-0.5 rounded-full font-mono font-bold text-[10px] border ${
                              (member.status || 'ACTIVE') === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                              member.status === 'INACTIVE' ? 'bg-slate-800 text-slate-400 border-slate-700' :
                              'bg-rose-500/20 text-rose-400 border-rose-500/30'
                            }`}>
                              ● {member.status || 'ACTIVE'}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <div className="text-slate-200 font-semibold">{member.jobTitle || member.position || 'Team Member'}</div>
                            <div className="text-[10px] text-slate-400">{member.department || 'Digital Transformation'}</div>
                          </td>
                          <td className="p-3.5 font-mono">
                            <div className="text-amber-400 font-bold">{memberTasks.length} Active Tasks</div>
                            <div className="text-[10px] text-slate-400">{memberProjects.length} Projects</div>
                          </td>
                          <td className="p-3.5 text-right pr-5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setViewingMember(member)}
                                title="View Comprehensive User Detail & Metrics"
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {isAdmin && (
                                <>
                                  <button
                                    onClick={() => {
                                      setEditingMember(member);
                                      setMemberName(member.name);
                                      setMemberDisplayName(member.displayName || member.name);
                                      setMemberEmail(member.email);
                                      setMemberEmployeeCode(member.employeeCode || '');
                                      setMemberRole(member.role);
                                      setMemberStatus(member.status || 'ACTIVE');
                                      setMemberDept(member.department || 'Digital Transformation');
                                      setMemberJobTitle(member.jobTitle || 'Team Member');
                                      setMemberAvatar(member.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150');
                                      setShowAddMemberModal(true);
                                    }}
                                    title="Edit Master User"
                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-amber-400 transition-colors"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    onClick={() => handleOpenChangeRole(member)}
                                    title="Ubah Role (ADMIN / MEMBER)"
                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-sky-400 transition-colors"
                                  >
                                    <ShieldAlert className="w-3.5 h-3.5" />
                                  </button>

                                  {(member.status || 'ACTIVE') === 'ACTIVE' ? (
                                    <button
                                      onClick={() => handleDeactivateMember(member)}
                                      title="Deactivate User (Soft Deactivation)"
                                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-400 hover:text-amber-400 transition-colors"
                                    >
                                      <Power className="w-3.5 h-3.5" />
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => handleReactivateMember(member)}
                                      title="Reactivate User"
                                      className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 transition-colors"
                                    >
                                      <Power className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  <button
                                    onClick={() => handleOpenDeleteMember(member)}
                                    title="Delete Member"
                                    className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: MASTER PROJECT CATEGORY CRUD (New Master Prompt Requirement) */}
      {activeTab === 'master-categories' && (
        <div className="space-y-4 animate-fade-in">
          <div className="p-4 rounded-2xl glass-panel border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari kategori, code, deskripsi..."
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 w-64"
                />
              </div>

              <select
                value={categoryStatusFilter}
                onChange={(e) => setCategoryStatusFilter(e.target.value as any)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>

            {isAdmin && (
              <button
                onClick={handleOpenAddCategory}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20"
              >
                <Plus className="w-4 h-4" />
                <span>Add Category</span>
              </button>
            )}
          </div>

          <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-3.5 pl-5">Category Name</th>
                    <th className="p-3.5">Code</th>
                    <th className="p-3.5">Description</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-center">Display Order</th>
                    <th className="p-3.5">Related Projects</th>
                    <th className="p-3.5">Updated</th>
                    <th className="p-3.5 text-right pr-5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {filteredCategories.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        Tidak ada kategori proyek ditemukan.
                      </td>
                    </tr>
                  ) : (
                    filteredCategories.map(cat => {
                      const relatedProjectCount = projects.filter(p => p.category === cat.name || p.category === cat.code).length;

                      return (
                        <tr key={cat.id} className="hover:bg-slate-850/40 transition-colors">
                          <td className="p-3.5 pl-5">
                            <div className="font-bold text-white flex items-center gap-2">
                              <Tag className="w-3.5 h-3.5 text-amber-400" />
                              <span>{cat.name}</span>
                            </div>
                          </td>
                          <td className="p-3.5">
                            <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-slate-900 text-amber-300 border border-slate-800">
                              {cat.code}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-300 max-w-xs truncate">{cat.description || '-'}</td>
                          <td className="p-3.5">
                            <button
                              disabled={!isAdmin}
                              onClick={() => handleToggleCategoryStatus(cat)}
                              title="Klik untuk toggle status Active / Inactive"
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono transition-all ${
                                cat.status === 'ACTIVE'
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30'
                                  : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-750'
                              }`}
                            >
                              ● {cat.status}
                            </button>
                          </td>
                          <td className="p-3.5 font-mono text-center text-slate-300">{cat.displayOrder}</td>
                          <td className="p-3.5 font-mono">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              relatedProjectCount > 0 ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' : 'text-slate-400'
                            }`}>
                              {relatedProjectCount} Project(s)
                            </span>
                          </td>
                          <td className="p-3.5 font-mono text-slate-400 text-[11px]">
                            {cat.updatedAt ? new Date(cat.updatedAt).toLocaleDateString('id-ID') : '-'}
                          </td>
                          <td className="p-3.5 text-right pr-5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setViewingCategory(cat)}
                                title="View Details & Related Projects"
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {isAdmin && (
                                <>
                                  <button
                                    onClick={() => handleOpenEditCategory(cat)}
                                    title="Edit Category"
                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteCategory(cat)}
                                    title="Delete Category (Safety Protected)"
                                    className={`p-1.5 rounded-lg transition-colors ${
                                      relatedProjectCount > 0
                                        ? 'bg-slate-800/60 text-slate-600 cursor-not-allowed'
                                        : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400'
                                    }`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: MASTER PROJECT CRUD */}
      {activeTab === 'master-projects' && (
        <div className="space-y-4 animate-fade-in">
          <div className="p-4 rounded-2xl glass-panel border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari code, project name, category..."
                  value={projectSearch}
                  onChange={(e) => setProjectSearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 w-64"
                />
              </div>

              <select
                value={projectStatusFilter}
                onChange={(e) => setProjectStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="on_hold">On Hold</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-3.5 pl-5">Code & Project</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Health</th>
                    <th className="p-3.5">Manager</th>
                    <th className="p-3.5">Budget</th>
                    <th className="p-3.5">Timeline</th>
                    <th className="p-3.5 text-right pr-5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {filteredProjects.map(proj => {
                    const manager = users.find(u => u.id === proj.managerId);
                    const formattedBudget = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(proj.budget);

                    return (
                      <tr key={proj.id} className="hover:bg-slate-850/40 transition-colors">
                        <td className="p-3.5 pl-5">
                          <div className="font-bold text-white">{proj.name}</div>
                          <span className="text-[10px] font-mono text-amber-400 font-semibold">{proj.code}</span>
                        </td>
                        <td className="p-3.5 text-slate-400">{proj.category}</td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            proj.health === 'HEALTHY' ? 'bg-emerald-500/20 text-emerald-400' :
                            proj.health === 'ATTENTION' ? 'bg-amber-500/20 text-amber-300' :
                            'bg-rose-500/20 text-rose-400'
                          }`}>
                            {proj.health}
                          </span>
                        </td>
                        <td className="p-3.5 text-slate-300">{manager?.name || 'Unassigned'}</td>
                        <td className="p-3.5 font-mono text-slate-300">{formattedBudget}</td>
                        <td className="p-3.5 font-mono text-slate-400 text-[11px]">{proj.startDate} s/d {proj.targetEndDate}</td>
                        <td className="p-3.5 text-right pr-5">
                          {isAdmin && proj.status !== 'archived' && (
                            <button
                              onClick={() => handleArchiveProject(proj)}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] font-semibold"
                            >
                              Archive (Soft Delete)
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: MASTER TASK LIST */}
      {activeTab === 'master-tasks' && (
        <div className="space-y-4 animate-fade-in">
          <div className="p-4 rounded-2xl glass-panel border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari task code, title..."
                  value={taskSearch}
                  onChange={(e) => setTaskSearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 w-52 sm:w-60"
                />
              </div>

              <select
                value={taskProjectFilter}
                onChange={(e) => setTaskProjectFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none"
              >
                <option value="ALL">All Projects</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.code}</option>
                ))}
              </select>

              <select
                value={taskStatusFilter}
                onChange={(e) => setTaskStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="TO_DO">TO DO</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="BLOCKED">BLOCKED</option>
                <option value="WAITING">WAITING</option>
                <option value="DONE">DONE</option>
              </select>
            </div>

            <span className="text-xs font-mono text-slate-400">{filteredTasks.length} Tasks Listed</span>
          </div>

          <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-3.5 pl-5">Code & Title</th>
                    <th className="p-3.5">Project</th>
                    <th className="p-3.5">Assignee</th>
                    <th className="p-3.5">Priority</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Deadline</th>
                    <th className="p-3.5">Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {filteredTasks.map(t => {
                    const assignee = users.find(u => u.id === t.assigneeId);
                    const proj = projects.find(p => p.id === t.projectId);

                    return (
                      <tr key={t.id} className="hover:bg-slate-850/40 transition-colors">
                        <td className="p-3.5 pl-5">
                          <div className="font-semibold text-white">{t.title}</div>
                          <span className="text-[10px] font-mono text-amber-400">{t.taskCode}</span>
                        </td>
                        <td className="p-3.5 text-slate-400">{proj?.code}</td>
                        <td className="p-3.5 text-slate-300">{assignee?.name}</td>
                        <td className="p-3.5 font-mono font-bold text-amber-400">{t.priority}</td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                            t.status === 'DONE' ? 'bg-emerald-500/20 text-emerald-400' :
                            t.status === 'BLOCKED' ? 'bg-rose-500/20 text-rose-400' :
                            t.status === 'WAITING' ? 'bg-purple-500/20 text-purple-400' :
                            'bg-slate-800 text-slate-300'
                          }`}>
                            {t.status}
                          </span>
                        </td>
                        <td className="p-3.5 font-mono text-slate-300">{t.dueDate}</td>
                        <td className="p-3.5 font-mono font-bold text-amber-400">{t.progress}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: MASTER METADATA */}
      {activeTab === 'master-metadata' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-fade-in">
          {/* Master Status */}
          <div className="p-5 rounded-2xl glass-panel border border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
              Master Task Statuses & Rules
            </h3>
            <div className="space-y-2 text-xs">
              {[
                { status: 'BACKLOG', desc: 'Antrian ide/task belum diagendakan.' },
                { status: 'TO_DO', desc: 'Task siap dikerjakan sesuai sprint.' },
                { status: 'IN_PROGRESS', desc: 'Sedang aktif dikerjakan PIC.' },
                { status: 'BLOCKED', desc: '⛔ Terhambat issue eksternal (Rule 4: Wajib reason).' },
                { status: 'WAITING', desc: '⏳ Menunggu approval/resource (Rule 5: Wajib waiting_for).' },
                { status: 'DONE', desc: '✓ Selesai 100% (Rule 1: Auto 100% & completion date).' },
                { status: 'CANCELLED', desc: 'Dibatalkan oleh management.' },
              ].map(s => (
                <div key={s.status} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="font-bold text-white font-mono">{s.status}</span>
                  <p className="text-[11px] text-slate-400 mt-0.5">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Master Priority */}
          <div className="p-5 rounded-2xl glass-panel border border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400 font-mono">
              Master Priorities & Escalation Weight
            </h3>
            <div className="space-y-2 text-xs">
              {[
                { name: 'CRITICAL', score: '+25 Risk Pts', desc: 'Dampak kritis pada timeline bisnis / live blockers.' },
                { name: 'HIGH', score: '+18 Risk Pts', desc: 'Prioritas tinggi, milestone deliverables.' },
                { name: 'MEDIUM', score: '+8 Risk Pts', desc: 'Operasional rutin sprint berjalan.' },
                { name: 'LOW', score: '+2 Risk Pts', desc: 'Penyempurnaan non-kritis / nice to have.' },
              ].map(pr => (
                <div key={pr.name} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-white font-mono">{pr.name}</span>
                    <span className="text-[10px] text-amber-400 font-mono font-bold">{pr.score}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{pr.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Master Categories Info Card */}
          <div className="p-5 rounded-2xl glass-panel border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400 font-mono">
                Active Project Categories ({categories.filter(c => c.status === 'ACTIVE').length})
              </h3>
              <button
                onClick={() => setActiveTab('master-categories')}
                className="text-[10px] text-amber-400 hover:text-amber-300 font-bold"
              >
                Manage Categories →
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {categories.map(cat => (
                <div key={cat.id} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-white font-mono">{cat.name}</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-amber-300">{cat.code}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{cat.description || '-'}</p>
                  </div>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold font-mono ${
                    cat.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {cat.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 9: ALL OPERATIONAL RECORDS & AUDIT TRANSACTIONS */}
      {activeTab === 'all-transactions' && (
        <div className="space-y-4 animate-fade-in">
          <div className="p-4 rounded-2xl glass-panel border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-300">Filter Activity Type:</span>
              <select
                value={transactionTypeFilter}
                onChange={(e) => setTransactionTypeFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none"
              >
                <option value="ALL">All Activity Types</option>
                <option value="STATUS_CHANGE">STATUS CHANGE</option>
                <option value="PROGRESS_UPDATE">PROGRESS UPDATE</option>
                <option value="DAILY_CHECKIN">DAILY CHECK-IN</option>
                <option value="DAILY_CHECKOUT">DAILY CHECK-OUT</option>
                <option value="TASK_CREATED">TASK CREATED</option>
                <option value="MEETING_CONVERT">MEETING CONVERT</option>
              </select>
            </div>

            <span className="text-xs font-mono text-slate-400">{auditLogs.length} Records In Audit Trail</span>
          </div>

          <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden">
            <div className="divide-y divide-slate-800">
              {auditLogs.filter(log => transactionTypeFilter === 'ALL' || log.actionType === transactionTypeFilter).map(log => {
                const author = users.find(u => u.id === log.userId);

                return (
                  <div key={log.id} className="p-4 hover:bg-slate-850/40 transition-colors flex items-start justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.2 rounded font-mono font-bold text-[10px] ${
                          log.actionType === 'STATUS_CHANGE' ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30' :
                          log.actionType === 'PROGRESS_UPDATE' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                          log.actionType === 'DAILY_CHECKIN' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                          log.actionType === 'DAILY_CHECKOUT' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' :
                          'bg-slate-800 text-slate-300'
                        }`}>
                          {log.actionType}
                        </span>
                        <span className="font-semibold text-white">{log.targetName}</span>
                      </div>

                      <p className="text-slate-300 leading-relaxed text-[11px]">{log.details}</p>

                      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                        <span>By: {author?.name || 'System'}</span>
                        <span>•</span>
                        <span>{new Date(log.timestamp).toLocaleString('id-ID')}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 10: DATA RESET & INITIALIZATION (Master Prompt Section 10A) */}
      {activeTab === 'data-reset' && (
        <div className="space-y-6 animate-fade-in">
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/40">
                  <AlertOctagon className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-rose-400">
                    ADMIN-ONLY MAINTENANCE CENTER
                  </span>
                  <h2 className="text-lg font-bold text-white">
                    Data Management & System Reset
                  </h2>
                </div>
              </div>

              <button
                onClick={async () => {
                  const counts = await getTableCounts();
                  setTableCounts(counts);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-850 text-slate-300 text-xs border border-slate-700 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Counts</span>
              </button>
            </div>

            {/* Current Table Breakdown (All Master & Transaction Entities) */}
            <div className="space-y-3 text-xs">
              <span className="font-bold text-slate-300 block uppercase tracking-wider text-[11px] font-mono">
                Current Operational & Master Record Breakdown:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 font-mono">
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Projects</span>
                  <span className="text-base font-bold text-white mt-0.5 block">{tableCounts.projects}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Tasks</span>
                  <span className="text-base font-bold text-white mt-0.5 block">{tableCounts.tasks}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Meetings</span>
                  <span className="text-base font-bold text-white mt-0.5 block">{tableCounts.meetings}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Master Members</span>
                  <span className="text-base font-bold text-white mt-0.5 block">{tableCounts.members}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Categories</span>
                  <span className="text-base font-bold text-white mt-0.5 block">{tableCounts.categories}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Service Requests</span>
                  <span className="text-base font-bold text-white mt-0.5 block">{tableCounts.serviceRequests}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Deliverables</span>
                  <span className="text-base font-bold text-white mt-0.5 block">{tableCounts.deliverables}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Change Requests</span>
                  <span className="text-base font-bold text-white mt-0.5 block">{tableCounts.changeRequests}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Requirements</span>
                  <span className="text-base font-bold text-white mt-0.5 block">{tableCounts.requirementDocuments}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Master KPIs</span>
                  <span className="text-base font-bold text-amber-400 mt-0.5 block">{tableCounts.kpiConfigurations}</span>
                </div>
              </div>
            </div>

            {/* Clear Separation: Two Distinct Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3">
              
              {/* OPTION A: DELETE ALL DATA (CLEAN EMPTY STATE) */}
              <div className="p-5 rounded-2xl bg-rose-950/20 border border-rose-500/40 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-rose-300 flex items-center gap-2">
                      <Trash2 className="w-4 h-4 text-rose-400" />
                      <span>A. DELETE ALL DATA</span>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-mono font-bold text-[10px]">
                      Destructive • Zero Data
                    </span>
                  </div>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    Menghapus <strong>SELURUH MASTER DATA</strong> dan <strong>TRANSACTION DATA</strong> secara permanen.
                  </p>
                  <ul className="text-[11px] text-slate-400 space-y-1 list-disc list-inside">
                    <li>Semua Project, Task, Meeting, Member, Category = 0</li>
                    <li>Semua KPI Result, Service Request, Deliverable = 0</li>
                    <li><strong>TIDAK</strong> akan memunculkan data sampel/demo</li>
                    <li>Dashboard akan menampilkan kondisi kosong ("No data available")</li>
                  </ul>
                </div>

                <div className="pt-3 border-t border-rose-950">
                  <button
                    type="button"
                    onClick={() => setShowDeleteAllModal(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>PERMANENTLY DELETE ALL DATA</span>
                  </button>
                </div>
              </div>

              {/* OPTION B: RESET WITH SAMPLE DATA */}
              <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-amber-300 flex items-center gap-2">
                      <RotateCcw className="w-4 h-4 text-amber-400" />
                      <span>B. RESET WITH SAMPLE DATA</span>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-mono font-bold text-[10px]">
                      Enterprise Demo Dataset
                    </span>
                  </div>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    Menginisialisasi dataset sampel enterprise (ERP Transformation, Finance Automation, IT Procurement) untuk keperluan demonstrasi atau pengujian.
                  </p>
                  <ul className="text-[11px] text-slate-400 space-y-1 list-disc list-inside">
                    <li>Data ditandai secara eksplisit sebagai <code className="text-amber-300 font-mono">data_source = SAMPLE</code></li>
                    <li>Memuat relasi lengkap Project, Task, Check-In, dan KPI Master</li>
                    <li>Hanya dijalankan saat Admin secara eksplisit memilih opsi ini</li>
                  </ul>
                </div>

                <div className="pt-3 border-t border-amber-950">
                  <button
                    type="button"
                    disabled={isResetting}
                    onClick={handleResetWithSampleData}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 transition-all"
                  >
                    <RotateCcw className={`w-4 h-4 ${isResetting ? 'animate-spin' : ''}`} />
                    <span>{isResetting ? 'Initializing Sample Data...' : 'Reset with Sample Data'}</span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* MODAL: DELETE ALL DATA CONFIRMATION (Rule 6) */}
      <DeleteAllDataConfirmationModal
        isOpen={showDeleteAllModal}
        onClose={() => setShowDeleteAllModal(false)}
        onConfirmDelete={handleConfirmDeleteAllData}
      />

      {/* MODAL: ADD / EDIT MEMBER */}
      {showAddMemberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">
                {editingMember ? 'Edit Master Member' : 'Add New Master Member'}
              </h3>
              <button onClick={() => setShowAddMemberModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-3 text-xs max-h-[75vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ang Sukarno"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Display Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Ang"
                    value={memberDisplayName}
                    onChange={(e) => setMemberDisplayName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Corporate Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. ang.sukarno@modena.com"
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400 font-mono text-[11px]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Employee Code</label>
                  <input
                    type="text"
                    placeholder="EMP-10829"
                    value={memberEmployeeCode}
                    onChange={(e) => setMemberEmployeeCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400 font-mono text-[11px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Role *</label>
                  <select
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
                  >
                    <option value="admin">Admin</option>
                    <option value="project_manager">Project Manager</option>
                    <option value="member">Member</option>
                    <option value="stakeholder">Stakeholder</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Status *</label>
                  <select
                    value={memberStatus}
                    onChange={(e) => setMemberStatus(e.target.value as UserStatus)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="PENDING">PENDING</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Department</label>
                  <input
                    type="text"
                    value={memberDept}
                    onChange={(e) => setMemberDept(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Job Title / Position</label>
                  <input
                    type="text"
                    value={memberJobTitle}
                    onChange={(e) => setMemberJobTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Avatar URL</label>
                <input
                  type="url"
                  value={memberAvatar}
                  onChange={(e) => setMemberAvatar(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none font-mono text-[11px]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddMemberModal(false)}
                  className="px-4 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                >
                  Save Master User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT PROJECT CATEGORY (New Master Prompt Requirement) */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">
                  {editingCategory ? 'Edit Master Project Category' : 'Add New Project Category'}
                </h3>
              </div>
              <button onClick={() => setShowCategoryModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            {catFormError && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-400" />
                <span>{catFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCategory} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Enterprise Architecture"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Code * (Unique Identifier)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. EA, DIGITAL, FIN"
                  value={catCode}
                  onChange={(e) => setCatCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono uppercase focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Deskripsi ruang lingkup kategori project..."
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Status *</label>
                  <div className="flex items-center gap-3 mt-1.5">
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-200">
                      <input
                        type="radio"
                        name="categoryStatus"
                        value="ACTIVE"
                        checked={catStatus === 'ACTIVE'}
                        onChange={() => setCatStatus('ACTIVE')}
                        className="accent-amber-400"
                      />
                      <span>Active</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-400">
                      <input
                        type="radio"
                        name="categoryStatus"
                        value="INACTIVE"
                        checked={catStatus === 'INACTIVE'}
                        onChange={() => setCatStatus('INACTIVE')}
                        className="accent-slate-500"
                      />
                      <span>Inactive</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Display Order *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={catDisplayOrder}
                    onChange={(e) => setCatDisplayOrder(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="px-4 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                >
                  {editingCategory ? 'Update Category' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VIEW PROJECT CATEGORY DETAIL (New Master Prompt Requirement) */}
      {viewingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <Tag className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-base font-bold text-white">{viewingCategory.name}</h3>
                  <span className="text-[10px] font-mono font-bold text-amber-300">{viewingCategory.code}</span>
                </div>
              </div>
              <button onClick={() => setViewingCategory(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Deskripsi:</span>
                  <span className="text-slate-200 text-right max-w-xs">{viewingCategory.description || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Status:</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                    viewingCategory.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {viewingCategory.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Display Order:</span>
                  <span className="font-mono text-slate-200 font-bold">{viewingCategory.displayOrder}</span>
                </div>
              </div>

              <span className="font-bold text-slate-300 block uppercase tracking-wider text-[11px] font-mono">
                Projects Using This Category ({projects.filter(p => p.category === viewingCategory.name || p.category === viewingCategory.code).length}):
              </span>

              <div className="space-y-2 max-h-56 overflow-y-auto">
                {projects.filter(p => p.category === viewingCategory.name || p.category === viewingCategory.code).length === 0 ? (
                  <p className="text-slate-500 italic p-3 text-center bg-slate-900/60 rounded-xl">Belum ada project yang menggunakan kategori ini.</p>
                ) : (
                  projects.filter(p => p.category === viewingCategory.name || p.category === viewingCategory.code).map(proj => (
                    <div key={proj.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center">
                      <div>
                        <span className="text-[10px] font-mono text-amber-400 font-bold">{proj.code}</span>
                        <div className="font-semibold text-white">{proj.name}</div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        proj.health === 'HEALTHY' ? 'bg-emerald-500/20 text-emerald-400' :
                        proj.health === 'ATTENTION' ? 'bg-amber-500/20 text-amber-300' :
                        'bg-rose-500/20 text-rose-400'
                      }`}>
                        {proj.health}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setViewingCategory(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIEW MEMBER JOINED PROJECTS */}
      {viewingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <img src={viewingMember.avatar} alt={viewingMember.name} className="w-10 h-10 rounded-xl object-cover border border-slate-700" />
                <div>
                  <h3 className="text-base font-bold text-white">{viewingMember.name}</h3>
                  <p className="text-xs text-amber-400 font-semibold">{viewingMember.jobTitle} • {viewingMember.department}</p>
                </div>
              </div>
              <button onClick={() => setViewingMember(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <span className="font-bold text-slate-300 block uppercase tracking-wider text-[11px] font-mono">
                Joined Projects ({projects.filter(p => p.members.some(m => m.userId === viewingMember.id)).length}):
              </span>

              <div className="space-y-2 max-h-56 overflow-y-auto">
                {projects.filter(p => p.members.some(m => m.userId === viewingMember.id)).map(proj => {
                  const roleInProj = proj.members.find(m => m.userId === viewingMember.id)?.role || 'Member';
                  return (
                    <div key={proj.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center">
                      <div>
                        <span className="text-[10px] font-mono text-amber-400 font-bold">{proj.code}</span>
                        <div className="font-semibold text-white">{proj.name}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono">
                        {roleInProj}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setViewingMember(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: TEAMS SYNC SUMMARY (Section 27) */}
      {teamsSyncSummaryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-purple-500/40 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 text-purple-400 border-b border-slate-800 pb-3">
              <CheckCheck className="w-6 h-6" />
              <div>
                <h3 className="text-base font-bold text-white">Teams Synchronization Result</h3>
                <span className="text-[10px] text-slate-400 font-mono">Elapsed time: {teamsSyncSummaryModal.durationMs} ms</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">CREATED</span>
                <span className="text-base font-bold text-emerald-400 mt-1 block">+{teamsSyncSummaryModal.createdCount}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">UPDATED</span>
                <span className="text-base font-bold text-sky-400 mt-1 block">~{teamsSyncSummaryModal.updatedCount}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">CANCELLED</span>
                <span className="text-base font-bold text-slate-400 mt-1 block">{teamsSyncSummaryModal.cancelledCount}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">ERRORS</span>
                <span className="text-base font-bold text-slate-400 mt-1 block">{teamsSyncSummaryModal.failedCount}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setTeamsSyncSummaryModal(null)}
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/20"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DISCONNECT TEAMS CONFIRMATION (Section 26) */}
      {showTeamsDisconnectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-rose-500/40 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 text-rose-400 border-b border-slate-800 pb-3">
              <ShieldAlert className="w-6 h-6" />
              <div>
                <h3 className="text-base font-bold text-white">Disconnect Microsoft Teams?</h3>
                <span className="text-[10px] text-slate-400">Account: {teamsConfig.accountEmail}</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Existing imported meetings will remain in the application, but future automatic and manual synchronization will stop.
            </p>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px]">
              ℹ Data meeting historis dan action items yang telah dikonversi ke task <strong>tidak akan hilang</strong>.
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setShowTeamsDisconnectModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDisconnect}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold shadow-md shadow-rose-600/20"
              >
                Disconnect
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONNECT TEAMS ACCOUNT */}
      {showTeamsConnectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-purple-500/40 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold text-white">Connect Microsoft Teams</h3>
              </div>
              <button onClick={() => setShowTeamsConnectModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleConfirmConnect} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Microsoft 365 Work Email *</label>
                <input
                  type="email"
                  required
                  placeholder="ang.sukarno@modena.com"
                  value={teamsConnectEmail}
                  onChange={(e) => setTeamsConnectEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none focus:border-purple-400"
                />
              </div>

              <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-500/30 text-purple-200 text-[11px] space-y-1">
                <span className="font-bold block">Delegated Entra ID Permissions:</span>
                <p className="text-slate-300">
                  • OnlineMeetings.ReadWrite<br />
                  • Calendars.ReadWrite<br />
                  • User.Read & offline_access
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowTeamsConnectModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold shadow-md shadow-purple-600/30 flex items-center gap-1.5"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Connect & Consent</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* KPI CONFIGURATION MODAL (CREATE / EDIT / DUPLICATE) */}
      <KPIConfigModal
        isOpen={showKPIModal}
        onClose={() => { setShowKPIModal(false); setEditingKPI(null); }}
        onSave={handleSaveKPIModal}
        initialConfig={editingKPI}
        isDuplicate={isDuplicateKPI}
        projects={projects}
        categories={categories}
        users={users}
        existingConfigs={kpiConfigurations}
      />

      {/* KPI AUDIT LOG MODAL */}
      <KPIAuditLogModal
        isOpen={showKPIAuditModal}
        onClose={() => { setShowKPIAuditModal(false); setAuditKPI(null); }}
        kpi={auditKPI}
        auditLogs={kpiAuditLogs}
      />

      {/* KPI IMPORT / EXPORT MODAL */}
      <KPIImportExportModal
        isOpen={showKPIImportExportModal}
        onClose={() => setShowKPIImportExportModal(false)}
        configs={kpiConfigurations}
        onImport={importKPIConfigurations}
      />

      {/* MODAL: VIEW KPI DETAILS */}
      {viewingKPI && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-xl rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-mono font-bold text-xs border border-amber-500/30">
                  {viewingKPI.kpiCode}
                </span>
                <div>
                  <h3 className="text-base font-bold text-white">{viewingKPI.kpiName}</h3>
                  <span className="text-[11px] text-slate-400 font-mono">Category: {viewingKPI.category} • v{viewingKPI.version || 1}</span>
                </div>
              </div>
              <button onClick={() => setViewingKPI(null)} className="text-slate-400 hover:text-white text-base">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-300 text-xs bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                {viewingKPI.description || 'Tidak ada deskripsi spesifik.'}
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-slate-500 text-[10px] uppercase font-mono block">Measurement & Unit</span>
                  <span className="font-bold text-slate-200">{viewingKPI.measurementType} ({viewingKPI.unit})</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-slate-500 text-[10px] uppercase font-mono block">Direction</span>
                  <span className="font-bold text-amber-400">{viewingKPI.direction.replace(/_/g, ' ')}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800 font-mono">
                <div>
                  <span className="text-emerald-400 font-bold block text-[10px]">Target (Good)</span>
                  <span className="text-white font-bold">{viewingKPI.targetOperator} {viewingKPI.targetValue} {viewingKPI.unit}</span>
                </div>
                <div>
                  <span className="text-amber-400 font-bold block text-[10px]">Warning</span>
                  <span className="text-white font-bold">{viewingKPI.warningOperator} {viewingKPI.warningValue} {viewingKPI.unit}</span>
                </div>
                <div>
                  <span className="text-rose-400 font-bold block text-[10px]">Critical</span>
                  <span className="text-white font-bold">{viewingKPI.criticalOperator} {viewingKPI.criticalValue} {viewingKPI.unit}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between text-slate-400">
                  <span>Source Module:</span>
                  <span className="text-slate-200">{viewingKPI.sourceModule} ({viewingKPI.sourceEntity || 'Default Entity'})</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Calculation Expression:</span>
                  <span className="text-amber-300">{viewingKPI.calculationField || 'Standard Aggregate'}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Measurement Period:</span>
                  <span className="text-slate-200">{viewingKPI.measurementPeriod}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Owner / Custodian:</span>
                  <span className="text-slate-200">{viewingKPI.owner || 'System Administrator'}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  const target = viewingKPI;
                  setViewingKPI(null);
                  handleOpenAuditKPI(target);
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-purple-300 text-xs font-semibold"
              >
                <History className="w-3.5 h-3.5" />
                <span>View Audit History</span>
              </button>

              <button
                onClick={() => setViewingKPI(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DELETE KPI CONFIRMATION (WITH RULE 23 HISTORICAL SAFETY CHECK) */}
      {deletingKPI && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-rose-500/40 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2.5 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                <AlertOctagon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete KPI Configuration?</h3>
                <span className="text-xs text-rose-400 font-mono font-bold">[{deletingKPI.kpiCode}] {deletingKPI.kpiName}</span>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 space-y-1.5">
                <span className="font-bold flex items-center gap-1.5 text-amber-300">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span>Warning: Master Data Protection Rule</span>
                </span>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  This configuration may be used by existing operational KPI reports and dashboard calculations.
                </p>
                <p className="text-[11px] text-amber-300/90 leading-relaxed font-mono">
                  Jika KPI memiliki historical log, sistem akan otomatis melakukan <strong>Soft-Archive (ARCHIVED)</strong> agar laporan historis tidak rusak.
                </p>
              </div>

              <p className="text-slate-400 text-xs">
                Apakah Anda yakin ingin menghapus / mengarsipkan konfigurasi KPI ini?
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeletingKPI(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteKPI}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md shadow-rose-600/30 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete / Archive</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: UBAH ROLE MEMBER (ADMIN / MEMBER / PM / STAKEHOLDER) */}
      {roleChangingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-sky-500/40 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2.5 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Ubah Role Master User</h3>
                <span className="text-xs text-sky-400 font-mono font-bold">{roleChangingMember.name} ({roleChangingMember.email})</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex justify-between items-center text-slate-400">
                  <span>Role Saat Ini:</span>
                  <span className="font-mono font-bold text-amber-400 uppercase">{roleChangingMember.role}</span>
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 font-semibold block">Pilih Role Baru:</label>
                  <select
                    value={selectedNewRole}
                    onChange={(e) => setSelectedNewRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-400 font-semibold"
                  >
                    <option value="admin">ADMIN (Full Access & Master Management)</option>
                    <option value="project_manager">PROJECT MANAGER (Manage Projects & Team)</option>
                    <option value="member">MEMBER (Standard Operational Access)</option>
                    <option value="stakeholder">STAKEHOLDER (Read-Only & Approver Scope)</option>
                  </select>
                </div>
              </div>

              {roleChangingMember.role === 'admin' && selectedNewRole !== 'admin' && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px] space-y-1">
                  <span className="font-bold flex items-center gap-1.5 text-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Perhatian: Penurunan Hak Akses Admin</span>
                  </span>
                  <p>Sistem akan memverifikasi bahwa masih terdapat Administrator aktif lain sebelum perubahan ini disimpan.</p>
                </div>
              )}

              {memberActionError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-semibold flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                  <span>{memberActionError}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
              <button
                type="button"
                disabled={isSubmittingMemberAction}
                onClick={() => {
                  setRoleChangingMember(null);
                  setMemberActionError(null);
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold text-xs disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmittingMemberAction || selectedNewRole === roleChangingMember.role}
                onClick={handleConfirmChangeRole}
                className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs shadow-md shadow-sky-500/30 flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSubmittingMemberAction && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{isSubmittingMemberAction ? 'Menyimpan...' : 'Simpan Perubahan Role'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DELETE MASTER USER CONFIRMATION */}
      {deletingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-rose-500/40 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2.5 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Hapus Master User?</h3>
                <span className="text-xs text-rose-400 font-mono font-bold">{deletingMember.name} ({deletingMember.email})</span>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 space-y-1.5">
                <span className="font-bold flex items-center gap-1.5 text-rose-300">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <span>Konfirmasi Tindakan Hapus</span>
                </span>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Member <strong>{deletingMember.name}</strong> ({deletingMember.role.toUpperCase()}) akan dihapus dari sistem.
                </p>
                <p className="text-[11px] text-amber-300/90 leading-relaxed font-mono">
                  Sistem menjamin data historis audit, project, dan task tetap aman terlindungi melalui cascade/soft-isolation database.
                </p>
              </div>

              {deletingMember.role === 'admin' && (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-[11px]">
                  <strong>Proteksi Admin:</strong> Administrator terakhir tidak dapat dihapus untuk menjaga integritas akses sistem.
                </div>
              )}

              {memberActionError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-semibold flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                  <span>{memberActionError}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
              <button
                type="button"
                disabled={isSubmittingMemberAction}
                onClick={() => {
                  setDeletingMember(null);
                  setMemberActionError(null);
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold text-xs disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmittingMemberAction}
                onClick={handleConfirmDeleteMember}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md shadow-rose-600/30 flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSubmittingMemberAction && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{isSubmittingMemberAction ? 'Menghapus...' : 'Hapus Member'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: USER DETAIL INSPECTION (Projects, Tasks, Meetings, CRs, Deliverables) */}
      <UserDetailModal
        user={viewingMember}
        isOpen={!!viewingMember}
        onClose={() => setViewingMember(null)}
      />
    </div>
  );
};
