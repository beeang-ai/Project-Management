import React, { useState } from 'react';
import { 
  BarChart3, ShieldAlert, Users, Clock, AlertTriangle, 
  CheckCircle2, FileText, ArrowUpRight, Flame, Layers, Download, FileSpreadsheet, Database
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RawDataExportModal } from '../components/modals/RawDataExportModal';

export const ReportsView: React.FC = () => {
  const { projects, tasks, users, auditLogs, notifications, genericStatusHistories } = useApp();
  const [activeSubTab, setActiveSubTab] = useState<'portfolio' | 'team' | 'escalations' | 'export' | 'audit'>('portfolio');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const healthyProjects = projects.filter(p => p.health === 'HEALTHY').length;
  const attentionProjects = projects.filter(p => p.health === 'ATTENTION').length;
  const criticalProjects = projects.filter(p => p.health === 'CRITICAL').length;

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'DONE').length;
  const inProgressTasks = tasks.filter(t => t.status === 'IN_PROGRESS').length;
  const overdueTasks = tasks.filter(t => t.status !== 'DONE' && t.dueDate < '2026-08-26').length;
  const blockedTasks = tasks.filter(t => t.status === 'BLOCKED').length;

  // Delayed milestones across portfolio
  const delayedMilestones = projects.flatMap(p => 
    (p.milestones || []).filter(m => m.status === 'DELAYED' || (m.status !== 'COMPLETED' && m.targetDate < '2026-08-26'))
  ).length;

  // Team performance calculations
  const teamMetrics = users.filter(u => u.role === 'member' || u.role === 'project_manager').map(user => {
    const userTasks = tasks.filter(t => t.assigneeId === user.id);
    const userDone = userTasks.filter(t => t.status === 'DONE').length;
    const userOverdue = userTasks.filter(t => t.status !== 'DONE' && t.dueDate < '2026-08-26').length;
    const userScore = userTasks.length > 0 ? Math.round(((userDone * 1.0 + (userTasks.length - userOverdue) * 0.5) / (userTasks.length * 1.5)) * 100) : 100;

    return {
      user,
      total: userTasks.length,
      done: userDone,
      overdue: userOverdue,
      score: userScore,
    };
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-amber-400" />
            <span>Executive & Management Dashboard</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Visibility portfolio level, monitoring kinerja tim, audit trail historis, dan status eskalasi sistem.
          </p>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center p-1 rounded-xl bg-slate-850 border border-slate-800 self-start sm:self-center overflow-x-auto">
          {[
            { id: 'portfolio', label: 'Portfolio Overview' },
            { id: 'team', label: 'Team Performance' },
            { id: 'escalations', label: 'Escalation Center' },
            { id: 'export', label: 'Raw Data Export Center' },
            { id: 'audit', label: 'Audit Trail & Event Log' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                activeSubTab === tab.id
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Portfolio Executive Overview (Feature #12) */}
      {activeSubTab === 'portfolio' && (
        <div className="space-y-6">
          {/* Executive Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="p-4 rounded-2xl glass-panel border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">TOTAL PROJECTS</span>
              <span className="text-2xl font-mono font-bold text-white mt-1 block">{projects.length}</span>
              <span className="text-[10px] text-slate-400">Enterprise level</span>
            </div>

            <div className="p-4 rounded-2xl glass-panel border border-emerald-500/20">
              <span className="text-[11px] font-semibold text-emerald-400 block flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span>HEALTHY</span>
              </span>
              <span className="text-2xl font-mono font-bold text-white mt-1 block">{healthyProjects}</span>
              <span className="text-[10px] text-emerald-300/80">On schedule</span>
            </div>

            <div className="p-4 rounded-2xl glass-panel border border-amber-500/20">
              <span className="text-[11px] font-semibold text-amber-400 block flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                <span>ATTENTION</span>
              </span>
              <span className="text-2xl font-mono font-bold text-white mt-1 block">{attentionProjects}</span>
              <span className="text-[10px] text-amber-300/80">Require check</span>
            </div>

            <div className="p-4 rounded-2xl glass-panel border border-rose-500/20">
              <span className="text-[11px] font-semibold text-rose-400 block flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                <span>CRITICAL</span>
              </span>
              <span className="text-2xl font-mono font-bold text-white mt-1 block">{criticalProjects}</span>
              <span className="text-[10px] text-rose-300/80">Urgent action</span>
            </div>

            <div className="p-4 rounded-2xl glass-panel border border-slate-800">
              <span className="text-[11px] font-semibold text-rose-400 block">OVERDUE TASKS</span>
              <span className="text-2xl font-mono font-bold text-white mt-1 block">{overdueTasks}</span>
              <span className="text-[10px] text-slate-400">Deadline breach</span>
            </div>

            <div className="p-4 rounded-2xl glass-panel border border-slate-800">
              <span className="text-[11px] font-semibold text-amber-400 block">BLOCKED TASKS</span>
              <span className="text-2xl font-mono font-bold text-white mt-1 block">{blockedTasks}</span>
              <span className="text-[10px] text-slate-400">Dependency hold</span>
            </div>
          </div>

          {/* Portfolio Breakdown Table */}
          <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white font-mono uppercase">
                Portfolio Status & Health Matrix
              </h3>
              <span className="text-xs text-slate-400">{projects.length} Active Initiatives</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/60 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-3.5 pl-5">Project</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Health Status</th>
                    <th className="p-3.5">Progress</th>
                    <th className="p-3.5">Tasks (Done/Total)</th>
                    <th className="p-3.5">Diagnostics & Root Cause</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {projects.map(p => {
                    const pTasks = tasks.filter(t => t.projectId === p.id);
                    const pDone = pTasks.filter(t => t.status === 'DONE').length;
                    const pProgress = pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0;

                    return (
                      <tr key={p.id} className="hover:bg-slate-850/40 transition-colors">
                        <td className="p-3.5 pl-5">
                          <div className="font-bold text-white">{p.name}</div>
                          <span className="text-[10px] font-mono text-amber-400">{p.code}</span>
                        </td>
                        <td className="p-3.5 text-slate-400">{p.category}</td>
                        <td className="p-3.5">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.health === 'HEALTHY' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' :
                            p.health === 'ATTENTION' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30' :
                            'bg-rose-500/15 text-rose-400 border border-rose-500/30 animate-pulse'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              p.health === 'HEALTHY' ? 'bg-emerald-400' :
                              p.health === 'ATTENTION' ? 'bg-amber-400' : 'bg-rose-500'
                            }`}></span>
                            <span>{p.health}</span>
                          </span>
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div className="h-full bg-amber-400" style={{ width: `${pProgress}%` }}></div>
                            </div>
                            <span className="font-mono text-amber-300 font-bold">{pProgress}%</span>
                          </div>
                        </td>
                        <td className="p-3.5 font-mono text-slate-300">
                          {pDone} / {pTasks.length}
                        </td>
                        <td className="p-3.5 text-slate-400 max-w-xs text-[11px] leading-snug">
                          {p.healthReason || 'All on track'}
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

      {/* TAB 2: Team Performance (Feature #12) */}
      {activeSubTab === 'team' && (
        <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white font-mono uppercase">
              Team Member Workload & Delivery Performance
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Accountability matrix dan rasio penyelesaian tugas individu.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/60 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3.5 pl-5">Team Member</th>
                  <th className="p-3.5">Department</th>
                  <th className="p-3.5">Assigned Tasks</th>
                  <th className="p-3.5">Completed</th>
                  <th className="p-3.5">Overdue Tasks</th>
                  <th className="p-3.5">Performance Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {teamMetrics.map(tm => (
                  <tr key={tm.user.id} className="hover:bg-slate-850/40 transition-colors">
                    <td className="p-3.5 pl-5">
                      <div className="flex items-center gap-2.5">
                        <img src={tm.user.avatar} alt={tm.user.name} className="w-7 h-7 rounded-lg object-cover" />
                        <div>
                          <div className="font-bold text-white">{tm.user.name}</div>
                          <div className="text-[10px] text-slate-400">{tm.user.jobTitle}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-400">{tm.user.department}</td>
                    <td className="p-3.5 font-mono text-slate-300">{tm.total} Tasks</td>
                    <td className="p-3.5 font-mono text-emerald-400 font-bold">{tm.done} Done</td>
                    <td className="p-3.5 font-mono text-rose-400 font-bold">
                      {tm.overdue > 0 ? `${tm.overdue} Overdue` : '0'}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${tm.score >= 80 ? 'bg-emerald-400' : tm.score >= 60 ? 'bg-amber-400' : 'bg-rose-500'}`}
                            style={{ width: `${tm.score}%` }}
                          ></div>
                        </div>
                        <span className="font-mono font-bold text-white">{tm.score}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Escalation Center (Feature #8) */}
      {activeSubTab === 'escalations' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl glass-panel-red border border-rose-500/30 space-y-3">
            <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
              <ShieldAlert className="w-5 h-5" />
              <span>Automated Escalation Matrix (Tukang Nagih Digital)</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
              Sistem secara otomatis mengevaluasi task overdue dan melakukan eskalasi bertingkat tanpa menunggu manajer bertanya manual.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-amber-400 font-bold block">Day 1 Overdue</span>
                <span className="text-slate-300 text-[11px] mt-1 block">Notify Assignee</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-orange-400 font-bold block">Day 2 Overdue</span>
                <span className="text-slate-300 text-[11px] mt-1 block">Notify Assignee + PM</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-rose-400 font-bold block">Day 3 Overdue</span>
                <span className="text-slate-300 text-[11px] mt-1 block">Escalate to PM Blocker Review</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-rose-500/40">
                <span className="text-rose-500 font-bold block">Day 5+ Overdue</span>
                <span className="text-slate-300 text-[11px] mt-1 block">Critical Alert to Portfolio Mgmt</span>
              </div>
            </div>
          </div>

          {/* Active Overdue Tasks in Escalation */}
          <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white font-mono uppercase">
                Active Tasks Under Escalation
              </h3>
            </div>

            <div className="divide-y divide-slate-800">
              {tasks.filter(t => t.status !== 'DONE' && t.dueDate < '2026-08-26').map(task => {
                const assignee = users.find(u => u.id === task.assigneeId);
                const proj = projects.find(p => p.id === task.projectId);

                return (
                  <div key={task.id} className="p-4 hover:bg-slate-850/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-amber-400">{task.taskCode}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-xs text-slate-400">{proj?.name}</span>
                        <span className="px-2 py-0.2 rounded bg-rose-500 text-white text-[10px] font-bold">
                          ESCALATED
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white mt-1">{task.title}</h4>
                      {task.blockedReason && (
                        <p className="text-[11px] text-rose-400 mt-0.5">Blocker: {task.blockedReason}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <div className="text-right">
                        <span className="text-slate-400 block text-[11px]">PIC: {assignee?.name}</span>
                        <span className="font-mono text-rose-400 font-bold">Deadline: {task.dueDate}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Audit Trail (Feature #19) */}
      {activeSubTab === 'audit' && (
        <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white font-mono uppercase">
              System Audit Trail & Accountability Log
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Setiap perubahan status, progres harian, check-in, dan deteksi overdue tercatat permanen.</p>
          </div>

          <div className="divide-y divide-slate-800">
            {auditLogs.map(log => {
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
                        log.actionType === 'OVERDUE_DETECTION' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                        'bg-slate-800 text-slate-300'
                      }`}>
                        {log.actionType}
                      </span>
                      <span className="font-semibold text-white">{log.targetName}</span>
                    </div>

                    <p className="text-slate-300 leading-relaxed text-[11px]">{log.details}</p>

                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span>By: <strong className="text-slate-300">{author?.name || 'System'}</strong></span>
                      <span>•</span>
                      <span className="font-mono">{new Date(log.timestamp).toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
