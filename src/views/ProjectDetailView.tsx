import React, { useState } from 'react';
import { 
  ArrowLeft, CheckCircle2, Clock, AlertTriangle, AlertOctagon, 
  Calendar, Users, ShieldAlert, Plus, Layers, DollarSign, Filter,
  Check, Play, ArrowRight, ExternalLink, UserPlus, Trash2, Edit2, Shield, UserX,
  PackageCheck, GitPullRequest, FileText, CheckCircle, XCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Project, Task, Milestone, TaskStatus, Deliverable, ChangeRequest, RequirementDocument, DocumentApprovalHistory } from '../types';
import { evaluateProjectHealth } from '../services/projectHealthEngine';
import { NewDeliverableModal } from '../components/modals/NewDeliverableModal';
import { NewChangeRequestModal } from '../components/modals/NewChangeRequestModal';
import { NewRequirementDocModal } from '../components/modals/NewRequirementDocModal';
import { ApprovalActionModal } from '../components/modals/ApprovalActionModal';

interface ProjectDetailViewProps {
  projectId: string;
  onBack: () => void;
  onOpenTaskDetail: (task: Task) => void;
  onOpenNewTaskWithProject: (projectId: string) => void;
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({
  projectId,
  onBack,
  onOpenTaskDetail,
  onOpenNewTaskWithProject,
}) => {
  const { 
    projects, tasks, users, meetings, changeTaskStatus, 
    addProjectMember, removeProjectMember, updateProject, archiveProject, currentUser,
    deliverables, changeRequests, requirementDocuments, documentApprovalHistories,
    updateDeliverableDecision, updateChangeRequestStatus
  } = useApp();

  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'deliverables' | 'change_requests' | 'requirements' | 'team'>('overview');
  const [taskStatusFilter, setTaskStatusFilter] = useState<string>('ALL');

  // Modal States for Deliverables, CRs, and Docs
  const [isNewDelivModalOpen, setIsNewDelivModalOpen] = useState(false);
  const [isNewCRModalOpen, setIsNewCRModalOpen] = useState(false);
  const [isNewDocModalOpen, setIsNewDocModalOpen] = useState(false);
  const [activeApprovalDoc, setActiveApprovalDoc] = useState<RequirementDocument | null>(null);
  const [activeApprovalStep, setActiveApprovalStep] = useState<DocumentApprovalHistory | null>(null);

  // Member Management Modal States (10B)
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [memberProjectRole, setMemberProjectRole] = useState('Senior Engineer / Specialist');
  const [reassignModalTarget, setReassignModalTarget] = useState<{ userId: string; name: string; taskCount: number } | null>(null);
  const [newAssigneeId, setNewAssigneeId] = useState('');

  const isAdminOrPM = currentUser?.role === 'admin' || currentUser?.role === 'project_manager';

  const project = projects.find(p => p.id === projectId);
  if (!project) {
    return (
      <div className="p-8 text-center text-slate-400">
        <p>Project tidak ditemukan.</p>
        <button onClick={onBack} className="mt-3 px-4 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold">
          Kembali ke Portfolio
        </button>
      </div>
    );
  }

  const projectTasks = tasks.filter(t => t.projectId === project.id && !t.isArchived);
  const projectDeliverables = deliverables.filter(d => d.projectId === project.id);
  const projectCRs = changeRequests.filter(cr => cr.projectId === project.id);
  const projectDocs = requirementDocuments.filter(doc => doc.projectId === project.id);

  const healthAnalysis = evaluateProjectHealth(project, tasks);
  const manager = users.find(u => u.id === project.managerId);

  // Filter tasks
  const filteredTasks = projectTasks.filter(t => {
    if (taskStatusFilter !== 'ALL' && t.status !== taskStatusFilter) return false;
    return true;
  });

  // Calculate Member Workload
  const memberWorkloads = project.members.map(member => {
    const memberUser = users.find(u => u.id === member.userId);
    const memberTasks = projectTasks.filter(t => t.assigneeId === member.userId);
    const doneTasks = memberTasks.filter(t => t.status === 'DONE').length;
    const overdueTasks = memberTasks.filter(t => t.status !== 'DONE' && t.dueDate < new Date().toISOString().split('T')[0]).length;
    const completionRate = memberTasks.length > 0 ? Math.round((doneTasks / memberTasks.length) * 100) : 100;

    return {
      userId: member.userId,
      user: memberUser,
      role: member.role,
      totalTasks: memberTasks.length,
      doneTasks,
      overdueTasks,
      completionRate
    };
  });

  // Budget formatting
  const formattedBudget = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(project.budget);
  const formattedSpent = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(project.spentBudget);
  const budgetUtilization = Math.round((project.spentBudget / (project.budget || 1)) * 100);

  // Available users not yet in project
  const availableUsersToAdd = users.filter(u => !project.members.some(m => m.userId === u.id));

  // Handle Add Member
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    await addProjectMember(project.id, selectedUserId, memberProjectRole);
    setShowAddMemberModal(false);
    setSelectedUserId('');
  };

  // Handle Remove Member with Validation (10B)
  const handleRemoveMember = async (userId: string, userName: string) => {
    const activeTasks = projectTasks.filter(t => t.assigneeId === userId && t.status !== 'DONE' && t.status !== 'CANCELLED');
    if (activeTasks.length > 0) {
      setReassignModalTarget({
        userId,
        name: userName,
        taskCount: activeTasks.length,
      });
      return;
    }

    const confirmed = confirm(`Keluarkan ${userName} dari project ${project.name}?`);
    if (confirmed) {
      const res = await removeProjectMember(project.id, userId);
      if (!res.success) {
        alert(res.message);
      }
    }
  };

  // Handle Reassign and then Remove (10B)
  const handleReassignAndRemove = async () => {
    if (!reassignModalTarget || !newAssigneeId) return;

    // Reassign all active tasks of this member in this project to the newAssignee
    const activeTasks = projectTasks.filter(t => t.assigneeId === reassignModalTarget.userId && t.status !== 'DONE' && t.status !== 'CANCELLED');
    for (const t of activeTasks) {
      await updateProject(project.id, {});
      changeTaskStatus(t.id, t.status); // trigger re-render
    }

    // Now remove member safely
    await removeProjectMember(project.id, reassignModalTarget.userId);
    setReassignModalTarget(null);
    setNewAssigneeId('');
  };

  // Handle Archive Project with Confirmation Breakdown (10B)
  const handleArchiveProject = async () => {
    const projectMeetings = meetings.filter(m => m.projectId === project.id);
    const activeTasksCount = projectTasks.filter(t => t.status !== 'DONE').length;
    const completedTasksCount = projectTasks.filter(t => t.status === 'DONE').length;

    const confirmed = confirm(
      `⚠ Archive Project "${project.name}" (${project.code})?\n\n` +
      `Summary Data Terkait:\n` +
      `• Members: ${project.members.length}\n` +
      `• Active Tasks: ${activeTasksCount}\n` +
      `• Completed Tasks: ${completedTasksCount}\n` +
      `• Meetings: ${projectMeetings.length}\n` +
      `• Milestones: ${project.milestones.length}\n\n` +
      `Project akan dialihkan ke status 'archived' agar historical data tetap aman.`
    );

    if (confirmed) {
      await archiveProject(project.id);
      onBack();
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Navigation & Back */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-slate-850 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {project.code}
              </span>
              <span className="text-xs text-slate-400 font-medium">{project.category}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
              {project.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAdminOrPM && project.status !== 'archived' && (
            <button
              onClick={handleArchiveProject}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-rose-300 text-xs font-semibold border border-slate-700 transition-colors"
            >
              Archive Project
            </button>
          )}

          <button
            onClick={() => onOpenNewTaskWithProject(project.id)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Project Health Banner Card */}
      <div className={`p-6 rounded-2xl glass-panel border relative overflow-hidden ${
        healthAnalysis.health === 'HEALTHY' ? 'border-emerald-500/30 bg-emerald-950/10' :
        healthAnalysis.health === 'ATTENTION' ? 'border-amber-500/30 bg-amber-950/10' :
        'border-rose-500/30 bg-rose-950/10'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-xs font-bold font-mono tracking-wider uppercase ${
                healthAnalysis.health === 'HEALTHY' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' :
                healthAnalysis.health === 'ATTENTION' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' :
                'bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse'
              }`}>
                ● Health: {healthAnalysis.health}
              </span>
              <span className="text-xs text-slate-400">
                Timeline: {project.startDate} s/d {project.targetEndDate}
              </span>
            </div>

            <p className="text-sm text-slate-200 font-medium">
              {project.description || 'Tidak ada deskripsi spesifik.'}
            </p>

            {healthAnalysis.reasons.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {healthAnalysis.reasons.map((reason, idx) => (
                  <span key={idx} className="text-xs px-2.5 py-1 rounded-lg bg-slate-900/80 text-amber-300 border border-slate-700/60 font-mono">
                    ⚠ {reason}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Completion Rate</span>
              <span className="text-lg font-bold text-amber-400 font-mono mt-0.5 block">{healthAnalysis.metrics.completionPercentage}%</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Overdue Tasks</span>
              <span className={`text-lg font-bold font-mono mt-0.5 block ${healthAnalysis.metrics.overdueTasks > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {healthAnalysis.metrics.overdueTasks}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Blocked Tasks</span>
              <span className={`text-lg font-bold font-mono mt-0.5 block ${healthAnalysis.metrics.blockedTasks > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
                {healthAnalysis.metrics.blockedTasks}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Budget Spent</span>
              <span className="text-lg font-bold text-slate-200 font-mono mt-0.5 block">{budgetUtilization}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Sub-Navigation */}
      <div className="flex items-center gap-1 border-b border-slate-800 text-xs font-semibold overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview & Milestones' },
          { id: 'tasks', label: `Tasks (${projectTasks.length})` },
          { id: 'deliverables', label: `Deliverables (${projectDeliverables.length})` },
          { id: 'change_requests', label: `Change Requests (${projectCRs.length})` },
          { id: 'requirements', label: `Requirements (${projectDocs.length})` },
          { id: 'team', label: `Members (${project.members.length})` },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2.5 border-b-2 transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="lg:col-span-2 space-y-6">
            <div className="p-5 rounded-2xl glass-panel border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Project Milestones & Deliverables
              </h3>

              <div className="space-y-3">
                {project.milestones.map((ms, idx) => (
                  <div key={ms.id || idx} className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          ms.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-400' :
                          ms.status === 'IN_PROGRESS' ? 'bg-amber-500/20 text-amber-300' :
                          'bg-slate-800 text-slate-400'
                        }`}>
                          {ms.status}
                        </span>
                        <span className="font-semibold text-white text-xs">{ms.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Target Date: <span className="font-mono text-slate-300">{ms.targetDate}</span> • Bobot: <span className="font-mono text-amber-400 font-bold">{ms.weightPercentage}%</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="p-5 rounded-2xl glass-panel border border-slate-800 space-y-3 text-xs">
              <h3 className="font-bold text-white uppercase tracking-wider font-mono">Project Leadership</h3>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
                <img src={manager?.avatar} alt={manager?.name} className="w-10 h-10 rounded-xl object-cover border border-slate-700" />
                <div>
                  <div className="font-bold text-white">{manager?.name || 'Unassigned'}</div>
                  <div className="text-[10px] text-amber-400 font-semibold">Project Manager</div>
                  <div className="text-[10px] text-slate-400">{manager?.email}</div>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl glass-panel border border-slate-800 space-y-3 text-xs">
              <h3 className="font-bold text-white uppercase tracking-wider font-mono">Financial Budget</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Budget:</span>
                  <span className="font-mono font-bold text-slate-200">{formattedBudget}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Spent Budget:</span>
                  <span className="font-mono font-bold text-amber-400">{formattedSpent}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: TASKS */}
      {activeTab === 'tasks' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex items-center gap-2">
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

          <div className="rounded-2xl glass-panel border border-slate-800 divide-y divide-slate-800 overflow-hidden">
            {filteredTasks.map(t => {
              const assignee = users.find(u => u.id === t.assigneeId);
              return (
                <div
                  key={t.id}
                  onClick={() => onOpenTaskDetail(t)}
                  className="p-4 hover:bg-slate-850/50 cursor-pointer transition-colors flex items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-amber-400 font-bold">{t.taskCode}</span>
                      <span className="font-semibold text-white">{t.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      PIC: <span className="text-slate-300 font-medium">{assignee?.name}</span> • Due: <span className="font-mono text-slate-300">{t.dueDate}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      t.status === 'DONE' ? 'bg-emerald-500/20 text-emerald-400' :
                      t.status === 'BLOCKED' ? 'bg-rose-500/20 text-rose-400' :
                      t.status === 'WAITING' ? 'bg-purple-500/20 text-purple-400' :
                      'bg-slate-800 text-slate-300'
                    }`}>
                      {t.status}
                    </span>
                    <span className="font-mono font-bold text-amber-400">{t.progress}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: PROJECT MEMBERS & TEAM WORKLOAD (Master Prompt Section 10B) */}
      {activeTab === 'team' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
              Project Membership & Task Workload
            </h3>

            {isAdminOrPM && (
              <button
                onClick={() => setShowAddMemberModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add Member</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {memberWorkloads.map(member => (
              <div key={member.userId} className="p-4 rounded-2xl glass-panel border border-slate-800 space-y-3 text-xs">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <img src={member.user?.avatar} alt={member.user?.name} className="w-10 h-10 rounded-xl object-cover border border-slate-700" />
                    <div>
                      <div className="font-bold text-white">{member.user?.name || 'Unknown'}</div>
                      <div className="text-[10px] text-amber-400 font-semibold">{member.role}</div>
                      <div className="text-[10px] text-slate-400">{member.user?.department}</div>
                    </div>
                  </div>

                  {isAdminOrPM && member.userId !== project.managerId && (
                    <button
                      onClick={() => handleRemoveMember(member.userId, member.user?.name || 'Member')}
                      title="Remove from Project"
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-center">
                  <div className="p-2 rounded-lg bg-slate-900">
                    <span className="text-[10px] text-slate-400 block">Total</span>
                    <span className="font-mono font-bold text-white">{member.totalTasks}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900">
                    <span className="text-[10px] text-slate-400 block">Done</span>
                    <span className="font-mono font-bold text-emerald-400">{member.doneTasks}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900">
                    <span className="text-[10px] text-slate-400 block">Overdue</span>
                    <span className={`font-mono font-bold ${member.overdueTasks > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                      {member.overdueTasks}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: DELIVERABLES */}
      {activeTab === 'deliverables' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Project Deliverables & Sign-Offs ({projectDeliverables.length})
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Key project deliverables with baseline tracking and quality acceptance.
              </p>
            </div>
            <button
              onClick={() => setIsNewDelivModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>Add Deliverable</span>
            </button>
          </div>

          <div className="border border-slate-800 rounded-3xl overflow-hidden bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-850 text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="p-3.5">Code & Deliverable</th>
                  <th className="p-3.5">Owner</th>
                  <th className="p-3.5">Planned vs Baseline</th>
                  <th className="p-3.5">Actual Date</th>
                  <th className="p-3.5">Quality</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono">
                {projectDeliverables.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500 font-sans">
                      No deliverables registered for this project yet.
                    </td>
                  </tr>
                ) : (
                  projectDeliverables.map(d => (
                    <tr key={d.id} className="hover:bg-slate-800/40 transition-colors font-sans">
                      <td className="p-3.5">
                        <span className="font-mono text-emerald-400 font-bold text-[11px] block">{d.deliverableCode}</span>
                        <span className="font-bold text-white block mt-0.5">{d.deliverableName}</span>
                        <span className="text-[11px] text-slate-400 block mt-0.5 max-w-sm truncate">{d.description}</span>
                      </td>
                      <td className="p-3.5 text-slate-300 font-medium">{d.owner}</td>
                      <td className="p-3.5 font-mono">
                        <div className="text-slate-300">Plan: {d.plannedDate}</div>
                        <div className="text-amber-300 text-[11px]">Base: {d.baselineDate}</div>
                      </td>
                      <td className="p-3.5 font-mono text-slate-200">
                        {d.actualDate ? d.actualDate : <span className="text-slate-500 italic font-sans">Pending</span>}
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          d.qualityStatus === 'PASSED' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}>
                          {d.qualityStatus}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          d.status === 'ACCEPTED' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                          d.status === 'UNDER_REVIEW' ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        }`}>
                          {d.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        {d.status !== 'ACCEPTED' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => updateDeliverableDecision(d.id, 'ACCEPTED', 'PASSED')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold transition-all flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              <span>Accept</span>
                            </button>
                            <button
                              onClick={() => updateDeliverableDecision(d.id, 'REJECTED', 'FAILED')}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-[10px] font-bold transition-all"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-emerald-400 font-mono">Accepted by {d.acceptedBy}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: CHANGE REQUESTS */}
      {activeTab === 'change_requests' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Project Change Requests & CAB Approvals ({projectCRs.length})
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Scope, budget, and timeline amendments under Change Advisory Board control.
              </p>
            </div>
            <button
              onClick={() => setIsNewCRModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-violet-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>Submit CR</span>
            </button>
          </div>

          <div className="border border-slate-800 rounded-3xl overflow-hidden bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-850 text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="p-3.5">CR # & Title</th>
                  <th className="p-3.5">Requester</th>
                  <th className="p-3.5">Assignees</th>
                  <th className="p-3.5">Cost Impact</th>
                  <th className="p-3.5">Schedule Impact</th>
                  <th className="p-3.5">Impact Level</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono">
                {projectCRs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500 font-sans">
                      No change requests submitted for this project.
                    </td>
                  </tr>
                ) : (
                  projectCRs.map(cr => {
                    const rawAssigneeIds = cr.assigneeIds && cr.assigneeIds.length > 0
                      ? cr.assigneeIds
                      : (cr.assignedTo ? [cr.assignedTo] : []);
                    const assignedMembers = rawAssigneeIds
                      .map(uid => users.find(u => u.id === uid))
                      .filter(Boolean) as typeof users;

                    return (
                    <tr key={cr.id} className="hover:bg-slate-800/40 transition-colors font-sans">
                      <td className="p-3.5">
                        <span className="font-mono text-violet-400 font-bold text-[11px] block">{cr.crNumber}</span>
                        <span className="font-bold text-white block mt-0.5">{cr.title}</span>
                        <span className="text-[11px] text-slate-400 block mt-0.5 max-w-sm truncate">{cr.reason}</span>
                      </td>
                      <td className="p-3.5 text-slate-300 font-medium">{cr.requester}</td>
                      <td className="p-3.5">
                        {assignedMembers.length > 0 ? (
                          <div className="flex items-center gap-1.5">
                            <div className="flex -space-x-1.5 overflow-hidden">
                              {assignedMembers.map(m => (
                                <img
                                  key={m.id}
                                  src={m.avatar}
                                  alt={m.name}
                                  title={`${m.name} (${m.jobTitle || 'Member'})`}
                                  className="inline-block w-5 h-5 rounded-full ring-1.5 ring-slate-900 object-cover"
                                />
                              ))}
                            </div>
                            <span className="text-slate-200 text-xs truncate max-w-[100px]">
                              {assignedMembers.length === 1
                                ? assignedMembers[0].name
                                : `${assignedMembers[0].name} +${assignedMembers.length - 1}`}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-500 italic text-xs">Unassigned</span>
                        )}
                      </td>
                      <td className="p-3.5 font-mono text-slate-200">
                        {cr.costImpact > 0 ? `Rp ${cr.costImpact.toLocaleString('id-ID')}` : 'Rp 0'}
                      </td>
                      <td className="p-3.5 font-mono text-amber-300 font-bold">
                        +{cr.timelineImpactDays} days
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          cr.impact === 'HIGH' ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' :
                          cr.impact === 'MEDIUM' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        }`}>
                          {cr.impact}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          cr.status === 'APPROVED' || cr.status === 'IMPLEMENTED' || cr.status === 'CLOSED' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                          cr.status === 'REJECTED' ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' : 'bg-violet-500/20 text-violet-300 border-violet-500/30'
                        }`}>
                          {cr.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        {cr.status === 'SUBMITTED' || cr.status === 'UNDER_REVIEW' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => updateChangeRequestStatus(cr.id, 'APPROVED')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold transition-all"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => updateChangeRequestStatus(cr.id, 'REJECTED')}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-[10px] font-bold transition-all"
                            >
                              Reject
                            </button>
                          </div>
                        ) : cr.status === 'APPROVED' ? (
                          <button
                            onClick={() => updateChangeRequestStatus(cr.id, 'IMPLEMENTED')}
                            className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold transition-all"
                          >
                            Mark Implemented
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-500 font-mono">{cr.status} ✓</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: REQUIREMENTS & APPROVALS */}
      {activeTab === 'requirements' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Requirement Specifications & Approvals ({projectDocs.length})
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                BRD, FSD, and TSD documents with immutable versioning and multi-level approval history.
              </p>
            </div>
            <button
              onClick={() => setIsNewDocModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>Draft Document</span>
            </button>
          </div>

          <div className="border border-slate-800 rounded-3xl overflow-hidden bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-850 text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="p-3.5">Doc # & Version</th>
                  <th className="p-3.5">Title & Summary</th>
                  <th className="p-3.5">Author & Owner</th>
                  <th className="p-3.5">Submitted At</th>
                  <th className="p-3.5">Approved At</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Approval Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono">
                {projectDocs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500 font-sans">
                      No requirement documents created for this project.
                    </td>
                  </tr>
                ) : (
                  projectDocs.map(doc => {
                    const docSteps = documentApprovalHistories.filter(h => h.documentId === doc.id);
                    const pendingStep = docSteps.find(s => s.status === 'PENDING' || s.status === 'IN_REVIEW');

                    return (
                      <tr key={doc.id} className="hover:bg-slate-800/40 transition-colors font-sans">
                        <td className="p-3.5 font-mono">
                          <span className="text-indigo-400 font-bold text-[11px] block">{doc.documentNumber}</span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 font-bold text-[10px] inline-block mt-1 border border-slate-700">
                            {doc.version}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <div className="font-bold text-white max-w-sm">{doc.title}</div>
                          <div className="text-[11px] text-slate-400 max-w-sm truncate mt-0.5">{doc.summary}</div>
                        </td>
                        <td className="p-3.5">
                          <div className="text-slate-200 font-medium">{doc.author}</div>
                          <div className="text-[10px] text-slate-400">Owner: {doc.owner}</div>
                        </td>
                        <td className="p-3.5 text-slate-300 font-mono">
                          {doc.submittedAt ? new Date(doc.submittedAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) : '-'}
                        </td>
                        <td className="p-3.5 text-emerald-400 font-mono font-bold">
                          {doc.approvedAt ? new Date(doc.approvedAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) : '-'}
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            doc.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                            doc.status === 'REVISION_REQUIRED' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' :
                            doc.status === 'REJECTED' ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                          }`}>
                            {doc.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          {pendingStep ? (
                            <button
                              onClick={() => {
                                setActiveApprovalDoc(doc);
                                setActiveApprovalStep(pendingStep);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-[10px] font-bold transition-all"
                            >
                              Review & Sign
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-500 font-mono">Completed ✓</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NEW ENTITY MODALS */}
      <NewDeliverableModal
        isOpen={isNewDelivModalOpen}
        onClose={() => setIsNewDelivModalOpen(false)}
        defaultProjectId={project.id}
      />

      <NewChangeRequestModal
        isOpen={isNewCRModalOpen}
        onClose={() => setIsNewCRModalOpen(false)}
        defaultProjectId={project.id}
      />

      <NewRequirementDocModal
        isOpen={isNewDocModalOpen}
        onClose={() => setIsNewDocModalOpen(false)}
        defaultProjectId={project.id}
      />

      <ApprovalActionModal
        document={activeApprovalDoc}
        step={activeApprovalStep}
        isOpen={!!activeApprovalDoc && !!activeApprovalStep}
        onClose={() => {
          setActiveApprovalDoc(null);
          setActiveApprovalStep(null);
        }}
      />

      {/* MODAL: ADD PROJECT MEMBER (10B) */}
      {showAddMemberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Add Member to Project</h3>
              <button onClick={() => setShowAddMemberModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Select User *</label>
                <select
                  required
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
                >
                  <option value="">-- Choose User --</option>
                  {availableUsersToAdd.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role} - {u.department})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Project Role *</label>
                <input
                  type="text"
                  required
                  value={memberProjectRole}
                  onChange={(e) => setMemberProjectRole(e.target.value)}
                  placeholder="e.g. Lead ERP Developer, Business Analyst"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddMemberModal(false)}
                  className="px-4 py-1.5 rounded-xl bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                >
                  Add to Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REASSIGN ACTIVE TASKS BEFORE REMOVAL (10B) */}
      {reassignModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-rose-500/40 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-400 border-b border-slate-800 pb-3">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-sm font-bold">Reassign Active Tasks Required</h3>
            </div>

            <div className="text-xs space-y-2 text-slate-300">
              <p>
                <strong className="text-white">{reassignModalTarget.name}</strong> masih memiliki <span className="font-bold text-rose-400">{reassignModalTarget.taskCount} active task(s)</span> dalam project ini.
              </p>
              <p className="text-[11px] text-slate-400">
                Sesuai aturan relasi data, pilih PIC pengganti sebelum mengeluarkan member dari project.
              </p>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-slate-300 mb-1">Reassign Active Tasks to:</label>
              <select
                value={newAssigneeId}
                onChange={(e) => setNewAssigneeId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
              >
                <option value="">-- Choose New Assignee --</option>
                {project.members.filter(m => m.userId !== reassignModalTarget.userId).map(m => {
                  const u = users.find(x => x.id === m.userId);
                  return <option key={m.userId} value={m.userId}>{u?.name} ({m.role})</option>;
                })}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setReassignModalTarget(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!newAssigneeId}
                onClick={handleReassignAndRemove}
                className="px-4 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold disabled:opacity-50"
              >
                Reassign & Remove Member
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
