import React, { useState } from 'react';
import { Plus, X, Check, AlertTriangle, Layers, Calendar, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Task, TaskPriority, TaskStatus } from '../../types';

interface NewTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProjectId?: string | null;
}

export const NewTaskModal: React.FC<NewTaskModalProps> = ({
  isOpen,
  onClose,
  defaultProjectId
}) => {
  const { projects, users, currentUser, createTask, tasks } = useApp();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState(defaultProjectId || projects[0]?.id || '');
  const [milestoneId, setMilestoneId] = useState('');
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<string[]>([currentUser.id]);
  const [reviewerId, setReviewerId] = useState(users[0]?.id || '');
  const [priority, setPriority] = useState<TaskPriority>('HIGH');
  const [status, setStatus] = useState<TaskStatus>('TO_DO');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [dueTime, setDueTime] = useState('17:00');
  const [estimatedHours, setEstimatedHours] = useState(4);
  const [blockedReason, setBlockedReason] = useState('');
  const [waitingFor, setWaitingFor] = useState('');
  const [selectedDependencies, setSelectedDependencies] = useState<string[]>([]);

  if (!isOpen) return null;

  const currentProject = projects.find(p => p.id === projectId);
  const projectTasks = tasks.filter(t => t.projectId === projectId);

  const toggleAssignee = (uid: string) => {
    if (selectedAssigneeIds.includes(uid)) {
      if (selectedAssigneeIds.length > 1) {
        setSelectedAssigneeIds(selectedAssigneeIds.filter(id => id !== uid));
      }
    } else {
      setSelectedAssigneeIds([...selectedAssigneeIds, uid]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (status === 'BLOCKED' && !blockedReason.trim()) {
      alert('Wajib mengisi alasan terhambat (Blocked Reason) sesuai Rule 4!');
      return;
    }
    if (status === 'WAITING' && !waitingFor.trim()) {
      alert('Wajib mengisi pihak yang sedang ditunggu (Waiting For) sesuai Rule 5!');
      return;
    }

    const finalAssigneeIds = selectedAssigneeIds.length > 0 ? selectedAssigneeIds : [currentUser.id];

    createTask({
      title: title.trim(),
      description: description.trim(),
      projectId,
      milestoneId: milestoneId || undefined,
      assigneeId: finalAssigneeIds[0],
      assigneeIds: finalAssigneeIds,
      reviewerId: reviewerId || undefined,
      priority,
      status,
      dueDate,
      dueTime,
      estimatedHours,
      blockedReason: status === 'BLOCKED' ? blockedReason.trim() : undefined,
      waitingFor: status === 'WAITING' ? waitingFor.trim() : undefined,
      dependencyTaskIds: selectedDependencies,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-2xl rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Create New Task</h2>
              <p className="text-[11px] text-slate-400">Tambahkan task baru dengan business rule and deadline scoring.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Title */}
          <div>
            <label className="block font-semibold text-slate-300 mb-1">Task Title *</label>
            <input
              type="text"
              required
              placeholder="Contoh: Finalisasi Alokasi Budget Q3..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* Project & Milestone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Project *</label>
              <select
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setMilestoneId('');
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Milestone</label>
              <select
                value={milestoneId}
                onChange={(e) => setMilestoneId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
              >
                <option value="">-- Tanpa Milestone --</option>
                {(currentProject?.milestones || []).map(m => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Assignees (Multiple PIC) & Reviewer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Assignees / PIC ({selectedAssigneeIds.length}) *
              </label>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-slate-900 border border-slate-700 min-h-[42px] max-h-28 overflow-y-auto">
                  {selectedAssigneeIds.map(uid => {
                    const u = users.find(x => x.id === uid);
                    return (
                      <span
                        key={uid}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-semibold"
                      >
                        <img
                          src={u?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                          alt={u?.name || uid}
                          className="w-3.5 h-3.5 rounded-full object-cover"
                        />
                        <span className="truncate max-w-[100px]">{u?.name || uid}</span>
                        {selectedAssigneeIds.length > 1 && (
                          <button
                            type="button"
                            onClick={() => toggleAssignee(uid)}
                            className="text-slate-400 hover:text-rose-400 font-bold ml-0.5"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) {
                      toggleAssignee(e.target.value);
                    }
                  }}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none text-xs"
                >
                  <option value="">+ Tambah Assignee Lain...</option>
                  {users
                    .filter(u => !selectedAssigneeIds.includes(u.id))
                    .map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.jobTitle || u.department})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Reviewer / Lead</label>
              <select
                value={reviewerId}
                onChange={(e) => setReviewerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
              >
                <option value="">-- Pilih Reviewer --</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.jobTitle || u.department})</option>
                ))}
              </select>
            </div>
          </div>

          {/* Priority, Status & Estimated Hours */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
              >
                <option value="CRITICAL">🔴 Critical</option>
                <option value="HIGH">🟠 High</option>
                <option value="MEDIUM">🟡 Medium</option>
                <option value="LOW">🟢 Low</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Initial Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
              >
                <option value="TO_DO">TO DO</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="BLOCKED">BLOCKED ⛔</option>
                <option value="WAITING">WAITING ⏳</option>
                <option value="BACKLOG">BACKLOG</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Est. Hours</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* Blocked Reason (if selected) */}
          {status === 'BLOCKED' && (
            <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-500/30 space-y-1">
              <label className="block font-semibold text-rose-400">Blocked Reason (Wajib Rule 4) *</label>
              <input
                type="text"
                required
                placeholder="Penyebab blocker..."
                value={blockedReason}
                onChange={(e) => setBlockedReason(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none"
              />
            </div>
          )}

          {/* Waiting For (if selected) */}
          {status === 'WAITING' && (
            <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/30 space-y-1">
              <label className="block font-semibold text-purple-300">Waiting For (Wajib Rule 5) *</label>
              <input
                type="text"
                required
                placeholder="Pihak / approval yang sedang ditunggu..."
                value={waitingFor}
                onChange={(e) => setWaitingFor(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none"
              />
            </div>
          )}

          {/* Due Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Due Date *</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Target Due Time</label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block font-semibold text-slate-300 mb-1">Description & Acceptance Criteria</label>
            <textarea
              rows={3}
              placeholder="Rincian deliverables, kriteria selesai, dan instruksi..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-md shadow-amber-500/20"
            >
              Create Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
