import React, { useState } from 'react';
import { 
  X, CheckCircle2, Clock, AlertTriangle, AlertOctagon, 
  MessageSquare, Paperclip, Sparkles, Send, Check, ShieldAlert,
  Calendar, Layers, User as UserIcon, Link2, ExternalLink
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';
import { Task, TaskStatus, TaskPriority } from '../../types';

interface TaskDetailModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({ task, isOpen, onClose }) => {
  const { 
    tasks, projects, users, currentUser, 
    changeTaskStatus, addTaskDailyUpdate, addTaskComment, updateTask, deleteTask 
  } = useApp();

  const [activeTab, setActiveTab] = useState<'details' | 'updates' | 'comments' | 'attachments'>('details');
  const [newProgress, setNewProgress] = useState<number>(task?.progress || 0);
  const [updateNote, setUpdateNote] = useState<string>('');
  const [commentText, setCommentText] = useState<string>('');
  const [statusReason, setStatusReason] = useState<string>('');

  if (!isOpen || !task) return null;

  const currentTask = tasks.find(t => t.id === task.id) || task;
  const project = projects.find(p => p.id === currentTask.projectId);
  const rawAssigneeIds = currentTask.assigneeIds && currentTask.assigneeIds.length > 0
    ? currentTask.assigneeIds
    : (currentTask.assigneeId ? [currentTask.assigneeId] : []);
  const taskAssignees = users.filter(u => rawAssigneeIds.includes(u.id));
  const assignee = taskAssignees[0] || users.find(u => u.id === currentTask.assigneeId);
  const reviewer = users.find(u => u.id === currentTask.reviewerId);
  const creator = users.find(u => u.id === currentTask.createdById);

  const handleStatusChange = (newStatus: TaskStatus) => {
    if (newStatus === 'DONE') {
      confetti({ particleCount: 70, spread: 50, origin: { y: 0.7 } });
      changeTaskStatus(currentTask.id, 'DONE');
    } else if (newStatus === 'BLOCKED' || newStatus === 'WAITING') {
      const promptText = newStatus === 'BLOCKED' 
        ? prompt('Masukkan alasan terhambat (Blocked Reason):', currentTask.blockedReason || '')
        : prompt('Masukkan pihak yang sedang ditunggu (Waiting For):', currentTask.waitingFor || '');
      
      if (promptText && promptText.trim()) {
        changeTaskStatus(currentTask.id, newStatus, promptText.trim());
      }
    } else {
      changeTaskStatus(currentTask.id, newStatus);
    }
  };

  const handleAddUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateNote.trim()) return;
    addTaskDailyUpdate(currentTask.id, newProgress, updateNote.trim());
    setUpdateNote('');
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addTaskComment(currentTask.id, commentText.trim());
    setCommentText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-3xl rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Top Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {currentTask.taskCode}
              </span>
              <span className="text-xs text-slate-400">{project?.name}</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                currentTask.priority === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                currentTask.priority === 'HIGH' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                'bg-slate-800 text-slate-300'
              }`}>
                {currentTask.priority}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">{currentTask.title}</h2>
          </div>

          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Bar & Quick Actions */}
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 font-semibold">Status:</span>
            <select
              value={currentTask.status}
              onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
              className={`text-xs font-bold px-3 py-1.5 rounded-xl border bg-slate-950 focus:outline-none ${
                currentTask.status === 'DONE' ? 'border-emerald-500/50 text-emerald-400' :
                currentTask.status === 'BLOCKED' ? 'border-rose-500/50 text-rose-400' :
                currentTask.status === 'WAITING' ? 'border-purple-500/50 text-purple-400' :
                currentTask.status === 'IN_PROGRESS' ? 'border-sky-500/50 text-sky-400' :
                'border-slate-700 text-slate-200'
              }`}
            >
              <option value="BACKLOG">BACKLOG</option>
              <option value="TO_DO">TO DO</option>
              <option value="IN_PROGRESS">IN PROGRESS</option>
              <option value="BLOCKED">BLOCKED ⛔</option>
              <option value="WAITING">WAITING ⏳</option>
              <option value="DONE">DONE ✓</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          {/* Quick Mark Done Button */}
          {currentTask.status !== 'DONE' && (
            <button
              onClick={() => handleStatusChange('DONE')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/40 text-xs font-bold transition-all"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark as Done (100%)</span>
            </button>
          )}
        </div>

        {/* Risk Score Diagnostics Card (Feature #15) */}
        {currentTask.riskScore && (
          <div className={`p-4 rounded-2xl border ${
            currentTask.riskScore.level === 'CRITICAL' ? 'bg-rose-950/20 border-rose-500/30' :
            currentTask.riskScore.level === 'HIGH' ? 'bg-orange-950/20 border-orange-500/30' :
            'bg-slate-900 border-slate-800'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className={`w-4 h-4 ${
                  currentTask.riskScore.level === 'CRITICAL' ? 'text-rose-400' : 'text-amber-400'
                }`} />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-200 font-mono">
                  Deadline Risk Score: {currentTask.riskScore.level} ({currentTask.riskScore.score}/100)
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Formula: Proximity + Priority + Blocker</span>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-300">
              {currentTask.riskScore.reasons.map((r, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Tabs: Details, Daily Updates, Comments, Attachments */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-1">
          {[
            { id: 'details', label: 'Details & Spec' },
            { id: 'updates', label: `Daily Updates (${currentTask.dailyUpdates?.length || 0})` },
            { id: 'comments', label: `Comments (${currentTask.comments?.length || 0})` },
            { id: 'attachments', label: `Attachments (${currentTask.attachments?.length || 0})` },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-t-xl text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-slate-800 text-amber-400 border-t-2 border-amber-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB: Details */}
        {activeTab === 'details' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1 font-mono">
                Description & Acceptance Criteria:
              </label>
              <p className="text-xs text-slate-200 leading-relaxed bg-slate-900/60 p-3 rounded-xl border border-slate-800 whitespace-pre-line">
                {currentTask.description || 'Tidak ada deskripsi detail.'}
              </p>
            </div>

            {/* Source Meeting Traceability (Feature #9) */}
            {currentTask.sourceMeetingTitle && (
              <div className="p-3 rounded-xl bg-sky-950/20 border border-sky-500/30 flex items-center justify-between text-xs">
                <span className="text-sky-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Created from Meeting: <strong>"{currentTask.sourceMeetingTitle}"</strong></span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Traceable source</span>
              </div>
            )}

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 col-span-2 sm:col-span-1">
                <span className="text-slate-400 block text-[10px] uppercase font-mono">
                  Assignees ({taskAssignees.length})
                </span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {taskAssignees.length === 0 ? (
                    <span className="text-slate-400 font-semibold">{assignee?.name || 'Unassigned'}</span>
                  ) : (
                    taskAssignees.map(u => (
                      <span key={u.id} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px] text-white">
                        <img src={u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'} alt={u.name} className="w-3.5 h-3.5 rounded-full object-cover" />
                        <span className="truncate max-w-[90px]">{u.name}</span>
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-mono">Reviewer</span>
                <span className="font-semibold text-white mt-0.5 block">{reviewer?.name || 'Lead Reviewer'}</span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-mono">Deadline</span>
                <span className="font-semibold font-mono text-amber-400 mt-0.5 block">{currentTask.dueDate} ({currentTask.dueTime || '17:00'})</span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-mono">Est / Actual Hours</span>
                <span className="font-semibold font-mono text-white mt-0.5 block">{currentTask.estimatedHours}h / {currentTask.actualHours}h</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB: Daily Updates */}
        {activeTab === 'updates' && (
          <div className="space-y-4">
            {/* New Update Form */}
            <form onSubmit={handleAddUpdate} className="p-4 rounded-2xl bg-slate-900 border border-amber-500/30 space-y-3">
              <span className="text-xs font-bold text-amber-400 block">Log Update Harian & Progres</span>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Set Progres Aktual:</span>
                  <span className="font-mono font-bold text-amber-400">{newProgress}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={newProgress}
                  onChange={(e) => setNewProgress(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
                <input
                  type="text"
                  placeholder="Catatan update (e.g. Modul API selesai, lanjut integrasi database)..."
                  value={updateNote}
                  onChange={(e) => setUpdateNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!updateNote.trim()}
                  className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs disabled:opacity-50"
                >
                  Save Daily Update
                </button>
              </div>
            </form>

            {/* Updates History Timeline */}
            <div className="space-y-2.5 max-h-60 overflow-y-auto">
              {currentTask.dailyUpdates.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">Belum ada update harian tercatat.</p>
              ) : (
                currentTask.dailyUpdates.map(upd => {
                  const author = users.find(u => u.id === upd.authorId);
                  return (
                    <div key={upd.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
                      <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                        <span>{author?.name || 'Author'} • {upd.date}</span>
                        <span className="font-bold text-amber-400">{upd.progress}%</span>
                      </div>
                      <p className="text-slate-200">{upd.note}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB: Comments */}
        {activeTab === 'comments' && (
          <div className="space-y-4">
            <div className="space-y-2.5 max-h-60 overflow-y-auto">
              {currentTask.comments.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">Belum ada komentar.</p>
              ) : (
                currentTask.comments.map(c => {
                  const author = users.find(u => u.id === c.authorId);
                  return (
                    <div key={c.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
                      <div className="flex items-center gap-2">
                        <img src={author?.avatar} alt={author?.name} className="w-5 h-5 rounded-full object-cover" />
                        <span className="font-semibold text-white">{author?.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{new Date(c.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-slate-300 pl-7">{c.text}</p>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                placeholder="Tulis tanggapan atau instruksi..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                disabled={!commentText.trim()}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </div>
        )}

        {/* TAB: Attachments */}
        {activeTab === 'attachments' && (
          <div className="space-y-3">
            {currentTask.attachments.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">Belum ada file evidence / attachment.</p>
            ) : (
              currentTask.attachments.map(att => (
                <div key={att.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <Paperclip className="w-4 h-4 text-amber-400" />
                    <div>
                      <div className="font-semibold text-white">{att.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{att.size} • Uploaded by {att.uploadedBy}</div>
                    </div>
                  </div>
                  <button className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200">
                    Download
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
