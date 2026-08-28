import React, { useState } from 'react';
import { 
  AlertOctagon, CheckCircle2, Clock, Calendar, AlertTriangle, 
  Sparkles, ChevronRight, Check, ShieldAlert,
  MessageSquare, Plus
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { Task, TaskStatus, TaskPriority } from '../types';
import { parseISO, isPast, isToday } from 'date-fns';

interface MyDayViewProps {
  onOpenCheckIn: () => void;
  onOpenCheckOut: () => void;
  onOpenTaskDetail: (task: Task) => void;
  onOpenNewTask: () => void;
  onOpenMeetingDetail: (meetingId: string) => void;
}

export const MyDayView: React.FC<MyDayViewProps> = ({
  onOpenCheckIn,
  onOpenCheckOut,
  onOpenTaskDetail,
  onOpenNewTask,
  onOpenMeetingDetail
}) => {
  const { 
    currentUser, 
    tasks = [], 
    meetings = [], 
    projects = [], 
    changeTaskStatus, 
    addTaskDailyUpdate, 
    todayCheckIn, 
    todayCheckOut 
  } = useApp();

  const [quickUpdateTaskId, setQuickUpdateTaskId] = useState<string | null>(null);
  const [quickProgress, setQuickProgress] = useState<number>(50);
  const [quickNote, setQuickNote] = useState<string>('');
  const [blockModalTaskId, setBlockModalTaskId] = useState<string | null>(null);
  const [blockReason, setBlockReason] = useState<string>('');
  const [waitingModalTaskId, setWaitingModalTaskId] = useState<string | null>(null);
  const [waitingForText, setWaitingForText] = useState<string>('');

  const defaultAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';
  const safeUser = currentUser || {
    id: 'admin-user',
    name: 'Administrator',
    email: 'admin@modena.com',
    role: 'admin',
    avatar: defaultAvatar,
    department: 'Management',
    jobTitle: 'System Administrator'
  };

  const safeTasks: Task[] = Array.isArray(tasks) ? tasks.filter(Boolean) : [];
  const safeMeetings = Array.isArray(meetings) ? meetings.filter(Boolean) : [];
  const safeProjects = Array.isArray(projects) ? projects.filter(Boolean) : [];

  const todayStr = new Date().toISOString().split('T')[0]; // Current date
  const myTasks = safeTasks.filter(t => 
    t.assigneeId === safeUser.id || 
    (Array.isArray(t.assigneeIds) && t.assigneeIds.includes(safeUser.id))
  );

  // Groupings with defensive date parsing
  const overdueTasks = myTasks.filter(t => {
    if (!t || t.status === 'DONE' || t.status === 'CANCELLED') return false;
    if (!t.dueDate) return false;
    try {
      const d = parseISO(t.dueDate);
      if (isNaN(d.getTime())) return false;
      return isPast(d) && !isToday(d);
    } catch {
      return false;
    }
  });

  const dueTodayTasks = myTasks.filter(t => {
    if (!t || t.status === 'DONE' || t.status === 'CANCELLED') return false;
    if (!t.dueDate) return false;
    try {
      const d = parseISO(t.dueDate);
      if (isNaN(d.getTime())) return t.dueDate === todayStr;
      return isToday(d) || t.dueDate === todayStr;
    } catch {
      return t.dueDate === todayStr;
    }
  });

  const upcomingTasks = myTasks.filter(t => {
    if (!t || t.status === 'DONE' || t.status === 'CANCELLED') return false;
    if (!t.dueDate) return false;
    try {
      const d = parseISO(t.dueDate);
      if (isNaN(d.getTime())) return false;
      return !isPast(d) && !isToday(d);
    } catch {
      return false;
    }
  });

  const completedTodayTasks = myTasks.filter(t => t && t.status === 'DONE');

  // Today's meetings (defensive check on participantIds)
  const todayMeetings = safeMeetings.filter(m => {
    if (!m) return false;
    const participantIds = Array.isArray(m.participantIds) ? m.participantIds : [];
    return (
      m.date === todayStr && 
      (m.organizerId === safeUser.id || participantIds.includes(safeUser.id))
    );
  });

  // Critical Attention Task (highest risk)
  const criticalTasks = [...myTasks]
    .filter(t => t && t.status !== 'DONE' && t.status !== 'CANCELLED')
    .sort((a, b) => {
      const scoreA = a?.riskScore?.score ?? 0;
      const scoreB = b?.riskScore?.score ?? 0;
      return scoreB - scoreA;
    });
  
  const attentionTask = criticalTasks.length > 0 ? criticalTasks[0] : null;
  const attentionRiskLevel = attentionTask?.riskScore?.level || 'LOW';
  const attentionRiskScore = attentionTask?.riskScore?.score || 0;
  const attentionReasons = Array.isArray(attentionTask?.riskScore?.reasons) ? attentionTask.riskScore.reasons : [];

  // Daily Progress %
  const totalAssigned = myTasks.length;
  const totalDone = completedTodayTasks.length;
  const overallDayProgress = totalAssigned > 0 ? Math.round((totalDone / totalAssigned) * 100) : 100;

  const handleStatusClick = (task: Task, newStatus: TaskStatus) => {
    if (!task) return;
    if (newStatus === 'DONE') {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 }
      });
      changeTaskStatus(task.id, 'DONE');
    } else if (newStatus === 'BLOCKED') {
      setBlockModalTaskId(task.id);
      setBlockReason(task.blockedReason || '');
    } else if (newStatus === 'WAITING') {
      setWaitingModalTaskId(task.id);
      setWaitingForText(task.waitingFor || '');
    } else {
      changeTaskStatus(task.id, newStatus);
    }
  };

  const handleSaveQuickUpdate = (taskId: string) => {
    if (quickNote.trim()) {
      addTaskDailyUpdate(taskId, quickProgress, quickNote.trim());
      setQuickUpdateTaskId(null);
      setQuickNote('');
    }
  };

  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case 'CRITICAL':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-red-400 border border-red-500/40">🔴 Critical</span>;
      case 'HIGH':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-500/20 text-orange-400 border border-orange-500/40">🟠 High</span>;
      case 'MEDIUM':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">🟡 Medium</span>;
      case 'LOW':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">🟢 Low</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">⚪ Normal</span>;
    }
  };

  const userDisplayName = safeUser.name || 'User';
  const firstName = userDisplayName.split(' ')[0] || 'User';

  return (
    <div className="space-y-6 pb-12">
      {/* Hero Welcome & Day Header */}
      <div className="relative overflow-hidden rounded-2xl glass-panel p-6 border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900/90 to-amber-950/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold font-mono uppercase tracking-widest text-amber-400">
                DAILY COMMAND CENTER
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-xs text-slate-400 font-medium">
                {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Good Morning, {firstName} 👋
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
              {todayCheckIn ? (
                <span>
                  Check-in aktif pukul <strong className="text-amber-300">{todayCheckIn.checkInTime}</strong>. Fokus hari ini: <em className="text-slate-200">"{todayCheckIn.focusNote || 'Penyelesaian agenda prioritas'}"</em>
                </span>
              ) : (
                <span>
                  Sistem telah menyiapkan monitoring deadline harian. Mulai hari dengan check-in pekerjaan Anda.
                </span>
              )}
            </p>
          </div>

          {/* Quick CTA Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {!todayCheckIn && (
              <button
                onClick={onOpenCheckIn}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 transition-all scale-100 hover:scale-[1.02]"
              >
                <Sparkles className="w-4 h-4" />
                <span>Start Daily Check-In</span>
              </button>
            )}

            <button
              onClick={onOpenNewTask}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 font-semibold text-xs border border-slate-700 transition-colors"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>New Task</span>
            </button>

            <button
              onClick={onOpenCheckOut}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white font-semibold text-xs border border-slate-700/80 transition-colors"
            >
              <Clock className="w-4 h-4 text-sky-400" />
              <span>Evening Check-Out</span>
            </button>
          </div>
        </div>

        {/* Status Metrics 4 Pillars (Overdue, Due Today, Upcoming, Completed) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-6">
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 relative overflow-hidden group hover:border-rose-500/50 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                🔴 Overdue
              </span>
              <AlertOctagon className="w-4 h-4 text-rose-400/60" />
            </div>
            <div className="text-3xl font-extrabold text-white mt-2 font-mono">
              {overdueTasks.length}
            </div>
            <p className="text-[11px] text-rose-300/80 mt-1 font-medium">
              {overdueTasks.length > 0 ? 'Perlu tindakan cepat' : 'Bebas keterlambatan'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 relative overflow-hidden group hover:border-amber-500/50 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                🟠 Due Today
              </span>
              <Clock className="w-4 h-4 text-amber-400/60" />
            </div>
            <div className="text-3xl font-extrabold text-white mt-2 font-mono">
              {dueTodayTasks.length}
            </div>
            <p className="text-[11px] text-amber-300/80 mt-1 font-medium">
              Target deadline hari ini
            </p>
          </div>

          <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/25 relative overflow-hidden group hover:border-sky-500/50 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-400"></span>
                🟡 Upcoming
              </span>
              <Calendar className="w-4 h-4 text-sky-400/60" />
            </div>
            <div className="text-3xl font-extrabold text-white mt-2 font-mono">
              {upcomingTasks.length}
            </div>
            <p className="text-[11px] text-sky-300/80 mt-1 font-medium">
              Dalam 7 hari ke depan
            </p>
          </div>

          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 relative overflow-hidden group hover:border-emerald-500/50 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                🟢 Completed
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400/60" />
            </div>
            <div className="text-3xl font-extrabold text-white mt-2 font-mono">
              {completedTodayTasks.length}
            </div>
            <p className="text-[11px] text-emerald-300/80 mt-1 font-medium">
              Terselesaikan
            </p>
          </div>
        </div>
      </div>

      {/* Grid: Attention Required & Today's Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pillar 1 & 2: Attention Required / High Risk Detector */}
        <div className="lg:col-span-2 space-y-4">
          {attentionTask && attentionRiskLevel !== 'LOW' ? (
            <div className={`p-5 rounded-2xl border transition-all ${
              attentionRiskLevel === 'CRITICAL' 
                ? 'glass-panel-red shadow-glow-red' 
                : 'glass-panel-amber shadow-glow-amber'
            }`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 rounded-xl ${
                    attentionRiskLevel === 'CRITICAL' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-rose-400 font-mono">
                        ATTENTION REQUIRED • DEADLINE RISK: {attentionRiskLevel} ({attentionRiskScore}/100)
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-0.5">
                      [{attentionTask.taskCode}] {attentionTask.title}
                    </h3>
                  </div>
                </div>

                <button
                  onClick={() => onOpenTaskDetail(attentionTask)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-xs font-semibold text-white border border-slate-700 flex items-center gap-1 flex-shrink-0"
                >
                  <span>Detail</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Risk Reasons & Progress */}
              <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px] font-semibold mb-1">Risk Factors:</span>
                  <ul className="space-y-1 text-slate-200">
                    {attentionReasons.length === 0 ? (
                      <li className="text-slate-400">Parameter risiko dalam pemantauan otomatis.</li>
                    ) : (
                      attentionReasons.map((r, i) => (
                        <li key={`risk-reason-${i}`} className="flex items-center gap-1.5 text-rose-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                          <span>{r}</span>
                        </li>
                      ))
                    )}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-semibold">
                    <span className="text-slate-400">Current Progress</span>
                    <span className="text-amber-400 font-mono">{attentionTask.progress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                    <div 
                      className={`h-full rounded-full ${attentionRiskLevel === 'CRITICAL' ? 'bg-rose-500' : 'bg-amber-400'}`}
                      style={{ width: `${attentionTask.progress}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Deadline: <strong className="text-slate-200">{attentionTask.dueDate || '-'} ({attentionTask.dueTime || '17:00'})</strong></span>
                    <span>Status: <strong className="text-amber-400">{attentionTask.status}</strong></span>
                  </div>
                </div>
              </div>

              {/* Quick Update Row */}
              <div className="mt-3.5 flex items-center gap-2 pt-3 border-t border-white/10">
                <button
                  onClick={() => {
                    setQuickUpdateTaskId(attentionTask.id);
                    setQuickProgress(attentionTask.progress);
                  }}
                  className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Update Work Log</span>
                </button>
                {attentionTask.status !== 'DONE' && (
                  <button
                    onClick={() => handleStatusClick(attentionTask, 'DONE')}
                    className="px-3 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 font-semibold text-xs flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark Completed</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl glass-panel border border-emerald-500/20 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <div>
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">All Systems Nominal</h4>
                <p className="text-xs text-slate-300 mt-0.5">Tidak ada task dengan risiko kritis. Semua progres berjalan lancar.</p>
              </div>
            </div>
          )}

          {/* Quick Work Log Inline Modal */}
          {quickUpdateTaskId && (
            <div className="p-4 rounded-xl glass-panel-amber border border-amber-500/40 space-y-3 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300">Quick Daily Work Update</span>
                <button onClick={() => setQuickUpdateTaskId(null)} className="text-slate-400 hover:text-white text-xs">Batal</button>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Update Progress %:</span>
                  <span className="font-mono font-bold text-amber-400">{quickProgress}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={quickProgress}
                  onChange={(e) => setQuickProgress(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
                <input
                  type="text"
                  placeholder="Deskripsikan update aktual (e.g. Budget allocation selesai, menunggu approval Finance)..."
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => handleSaveQuickUpdate(quickUpdateTaskId)}
                  disabled={!quickNote.trim()}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs disabled:opacity-50"
                >
                  Save Update
                </button>
              </div>
            </div>
          )}

          {/* MY TASKS TODAY TABLE (Open -> Update -> Complete) */}
          <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <span>My Tasks Today</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs font-mono font-medium">
                    {dueTodayTasks.length + overdueTasks.length} Tasks
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Open → Update → Complete langsung dari satu tampilan.
                </p>
              </div>

              <div className="text-right">
                <span className="text-[11px] font-semibold text-slate-400 block">Daily Progress</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                    <div className="h-full bg-gradient-to-r from-amber-500 to-emerald-400" style={{ width: `${overallDayProgress}%` }}></div>
                  </div>
                  <span className="text-xs font-mono font-bold text-amber-400">{overallDayProgress}%</span>
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-800/80">
              {[...overdueTasks, ...dueTodayTasks].length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-80" />
                  <p className="font-semibold text-slate-200">Tidak ada task due hari ini</p>
                  <p className="text-[11px] mt-0.5">Semua pekerjaan hari ini sudah beres atau terjadwal di hari mendatang.</p>
                </div>
              ) : (
                Array.from(new Map([...overdueTasks, ...dueTodayTasks].map(t => [t.id, t])).values()).map((task) => {
                  const proj = safeProjects.find(p => p.id === task.projectId);
                  const isDone = task.status === 'DONE';
                  const isBlocked = task.status === 'BLOCKED';
                  const isWaiting = task.status === 'WAITING';
                  const isCriticalRisk = task?.riskScore?.level === 'CRITICAL';

                  return (
                    <div 
                      key={`myday-task-${task.id}`} 
                      className={`p-4 hover:bg-slate-850/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isDone ? 'opacity-60 bg-slate-900/30' : ''
                      }`}
                    >
                      {/* Left info */}
                      <div className="flex items-start gap-3 min-w-0">
                        {/* Checkbox Complete */}
                        <button
                          onClick={() => handleStatusClick(task, isDone ? 'IN_PROGRESS' : 'DONE')}
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-all ${
                            isDone 
                              ? 'bg-emerald-500 border-emerald-400 text-slate-950' 
                              : 'border-slate-600 hover:border-amber-400 bg-slate-900'
                          }`}
                        >
                          {isDone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </button>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-mono text-amber-400/90 font-semibold">{task.taskCode}</span>
                            <span className="text-slate-600">•</span>
                            <span className="text-[11px] text-slate-400 truncate">{proj?.name || 'Project'}</span>
                            {getPriorityBadge(task.priority)}
                            {isCriticalRisk && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-500 text-white animate-pulse">
                                ESCALATED
                              </span>
                            )}
                          </div>

                          <h3 
                            onClick={() => onOpenTaskDetail(task)}
                            className={`text-xs font-semibold mt-1 cursor-pointer hover:text-amber-300 transition-colors ${
                              isDone ? 'line-through text-slate-400' : 'text-slate-100'
                            }`}
                          >
                            {task.title}
                          </h3>

                          {/* Blocked / Waiting Notes */}
                          {isBlocked && (
                            <p className="text-[11px] text-rose-400 mt-1 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                              <span>Blocked: {task.blockedReason || 'Alasan blocker belum diinput'}</span>
                            </p>
                          )}
                          {isWaiting && (
                            <p className="text-[11px] text-purple-400 mt-1 flex items-center gap-1">
                              <Clock className="w-3 h-3 flex-shrink-0" />
                              <span>Waiting: {task.waitingFor || 'Menunggu feedback'}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Right controls: Status selector, Deadline, Quick Action */}
                      <div className="flex items-center gap-3 self-end sm:self-center flex-shrink-0">
                        <div className="text-right hidden md:block">
                          <span className="text-[11px] font-mono text-slate-400 block">{task.dueTime || '17:00'}</span>
                          <span className="text-[10px] text-amber-400/80 font-mono font-medium">{task.progress || 0}%</span>
                        </div>

                        {/* Status quick select */}
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusClick(task, e.target.value as TaskStatus)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-lg border bg-slate-900 focus:outline-none ${
                            task.status === 'DONE' ? 'border-emerald-500/40 text-emerald-400' :
                            task.status === 'IN_PROGRESS' ? 'border-sky-500/40 text-sky-400' :
                            task.status === 'BLOCKED' ? 'border-rose-500/40 text-rose-400' :
                            task.status === 'WAITING' ? 'border-purple-500/40 text-purple-400' :
                            'border-slate-700 text-slate-300'
                          }`}
                        >
                          <option value="TO_DO">TO DO</option>
                          <option value="IN_PROGRESS">IN PROGRESS</option>
                          <option value="BLOCKED">BLOCKED ⛔</option>
                          <option value="WAITING">WAITING ⏳</option>
                          <option value="DONE">DONE ✓</option>
                        </select>

                        <button
                          onClick={() => {
                            setQuickUpdateTaskId(task.id);
                            setQuickProgress(task.progress || 0);
                          }}
                          title="Log update harian"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-amber-300 border border-slate-700"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Pillar 3: Today's Meetings & Quick AI Agenda */}
        <div className="space-y-4">
          <div className="rounded-2xl glass-panel border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-amber-400" />
                  <span>Today's Meetings</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Sync & Action Items</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-xs font-mono font-bold">
                {todayMeetings.length}
              </span>
            </div>

            <div className="space-y-3">
              {todayMeetings.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs">
                  <p>Tidak ada meeting terjadwal hari ini.</p>
                </div>
              ) : (
                todayMeetings.map(meeting => {
                  const actionItems = Array.isArray(meeting.actionItems) ? meeting.actionItems : [];
                  const uncovertedActionItems = actionItems.filter(a => a && !a.isConverted).length;
                  const locationLower = (meeting.location || '').toLowerCase();
                  const isOnline = locationLower.includes('teams') || locationLower.includes('meet') || locationLower.includes('online');

                  return (
                    <div 
                      key={`today-meeting-${meeting.id}`}
                      onClick={() => onOpenMeetingDetail(meeting.id)}
                      className="p-3.5 rounded-xl bg-slate-850/60 hover:bg-slate-800 border border-slate-800/80 hover:border-slate-700 transition-all cursor-pointer space-y-2 group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-amber-400">
                          {meeting.startTime || '09:00'} - {meeting.endTime || '10:00'}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {isOnline ? 'Online' : 'Room'}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-slate-100 group-hover:text-amber-300 transition-colors">
                        {meeting.title}
                      </h4>

                      {meeting.agenda && (
                        <p className="text-[11px] text-slate-400 line-clamp-2">
                          {meeting.agenda}
                        </p>
                      )}

                      {actionItems.length > 0 && (
                        <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">{actionItems.length} Action Items</span>
                          {uncovertedActionItems > 0 ? (
                            <span className="text-amber-400 font-semibold flex items-center gap-1">
                              <span>{uncovertedActionItems} ready to convert</span>
                              <ChevronRight className="w-3 h-3" />
                            </span>
                          ) : (
                            <span className="text-emerald-400 font-semibold">✓ Converted</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick Workload Distribution */}
          <div className="rounded-2xl glass-panel border border-slate-800 p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
              My Active Projects Status
            </h3>
            <div className="space-y-3">
              {safeProjects.length === 0 ? (
                <div className="p-4 text-center text-slate-500 text-xs font-sans">
                  Belum ada active projects terdaftar.
                </div>
              ) : (
                safeProjects.slice(0, 3).map(proj => {
                  const projTasks = safeTasks.filter(t => t.projectId === proj.id);
                  const doneCount = projTasks.filter(t => t.status === 'DONE').length;
                  const pct = projTasks.length > 0 ? Math.round((doneCount / projTasks.length) * 100) : 0;
                  
                  const healthDot = 
                    proj.health === 'HEALTHY' ? 'bg-emerald-400' :
                    proj.health === 'ATTENTION' ? 'bg-amber-400' : 'bg-rose-500';

                  return (
                    <div key={`proj-status-${proj.id}`} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0 pr-2">
                          <span className={`w-2 h-2 rounded-full ${healthDot} flex-shrink-0`}></span>
                          <span className="font-semibold text-slate-200 truncate">{proj.name}</span>
                        </div>
                        <span className="font-mono text-amber-400 font-semibold flex-shrink-0">{pct}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-amber-500" style={{ width: `${pct}%` }}></div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Blocked Reason Modal */}
      {blockModalTaskId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md p-5 rounded-2xl glass-dropdown border border-rose-500/30 space-y-4">
            <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
              <AlertTriangle className="w-4 h-4" />
              <span>Konfirmasi Task BLOCKED (Rule 4)</span>
            </div>
            <p className="text-xs text-slate-300">
              Sesuai Business Rule: Setiap task yang berstatus <strong>BLOCKED</strong> wajib mencantumkan alasan terhambat (Blocker Reason) untuk keperluan monitoring dan eskalasi.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Alasan Terhambat (Blocker Description):</label>
              <textarea
                rows={3}
                placeholder="Contoh: Menunggu approval Finance / API vendor belum deploy..."
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setBlockModalTaskId(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  if (blockReason.trim()) {
                    changeTaskStatus(blockModalTaskId, 'BLOCKED', blockReason.trim());
                    setBlockModalTaskId(null);
                    setBlockReason('');
                  }
                }}
                disabled={!blockReason.trim()}
                className="px-4 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs disabled:opacity-50"
              >
                Set as Blocked
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Waiting For Modal */}
      {waitingModalTaskId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md p-5 rounded-2xl glass-dropdown border border-purple-500/30 space-y-4">
            <div className="flex items-center gap-2 text-purple-400 font-bold text-sm">
              <Clock className="w-4 h-4" />
              <span>Konfirmasi Task WAITING (Rule 5)</span>
            </div>
            <p className="text-xs text-slate-300">
              Sesuai Business Rule: Setiap task yang berstatus <strong>WAITING</strong> wajib mencantumkan pihak / feedback yang sedang ditunggu (Waiting For).
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Menunggu Siapa / Apa (Waiting For):</label>
              <input
                type="text"
                placeholder="Contoh: Menunggu review draft dari Bu Citra / Finance sign-off..."
                value={waitingForText}
                onChange={(e) => setWaitingForText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setWaitingModalTaskId(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  if (waitingForText.trim()) {
                    changeTaskStatus(waitingModalTaskId, 'WAITING', waitingForText.trim());
                    setWaitingModalTaskId(null);
                    setWaitingForText('');
                  }
                }}
                disabled={!waitingForText.trim()}
                className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs disabled:opacity-50"
              >
                Set as Waiting
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
