import React, { useState } from 'react';
import { X, GitPullRequest, DollarSign, Calendar, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface NewChangeRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProjectId?: string | null;
}

export const NewChangeRequestModal: React.FC<NewChangeRequestModalProps> = ({
  isOpen,
  onClose,
  defaultProjectId
}) => {
  const { projects, users, currentUser, createChangeRequest } = useApp();

  const [projectId, setProjectId] = useState(defaultProjectId || (projects[0]?.id || ''));
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reason, setReason] = useState('');
  const [businessImpact, setBusinessImpact] = useState('');
  const [technicalImpact, setTechnicalImpact] = useState('');
  const [impact, setImpact] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [priority, setPriority] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<string[]>([]);
  const [costImpact, setCostImpact] = useState<number>(0);
  const [timelineImpactDays, setTimelineImpactDays] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const activeUsers = users.filter(u => (u.status || 'ACTIVE') === 'ACTIVE');

  const toggleAssignee = (uid: string) => {
    if (selectedAssigneeIds.includes(uid)) {
      setSelectedAssigneeIds(selectedAssigneeIds.filter(id => id !== uid));
    } else {
      setSelectedAssigneeIds([...selectedAssigneeIds, uid]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !projectId) return;

    setIsSubmitting(true);
    try {
      await createChangeRequest({
        projectId,
        title: title.trim(),
        description: description.trim(),
        requester: currentUser.name,
        impact,
        priority,
        reason: reason.trim(),
        businessImpact: businessImpact.trim(),
        technicalImpact: technicalImpact.trim(),
        costImpact: Number(costImpact) || 0,
        timelineImpactDays: Number(timelineImpactDays) || 0,
        assignedTo: selectedAssigneeIds[0] || undefined,
        assigneeIds: selectedAssigneeIds
      });

      setTitle('');
      setDescription('');
      setSelectedAssigneeIds([]);
      onClose();
    } catch (err) {
      console.error('Error submitting change request:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-750 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-850/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-violet-500/15 border border-violet-500/30 text-violet-400">
              <GitPullRequest className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Submit Change Request (CR)</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Formally submit project scope, cost, or timeline modification for CAB approval.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
          
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Project *</label>
            <select
              required
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-violet-500"
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.code}: {p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Change Request Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Penambahan Modul Dual-Currency Settlement (IDR & USD)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Reason for Change & Justification *</label>
            <textarea
              rows={2}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Alasan bisnis, regulasi compliance, atau kebutuhan operasional mendasar..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Business Impact Assessment</label>
              <textarea
                rows={2}
                value={businessImpact}
                onChange={(e) => setBusinessImpact(e.target.value)}
                placeholder="Dampak pada flow bisnis, efisiensi waktu, keuntungan..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 resize-none"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Technical Impact Assessment</label>
              <textarea
                rows={2}
                value={technicalImpact}
                onChange={(e) => setTechnicalImpact(e.target.value)}
                placeholder="Modul terdampak, arsitektur database, API interface..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 resize-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Cost Impact (IDR)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-slate-400 font-mono">Rp</span>
                <input
                  type="number"
                  min="0"
                  value={costImpact}
                  onChange={(e) => setCostImpact(Number(e.target.value))}
                  placeholder="0"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-violet-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Schedule Impact (Days)</label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  value={timelineImpactDays}
                  onChange={(e) => setTimelineImpactDays(Number(e.target.value))}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-violet-500 font-mono"
                />
                <span className="absolute right-3.5 top-2.5 text-slate-400">days</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Impact Level</label>
              <select
                value={impact}
                onChange={(e) => setImpact(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-violet-500"
              >
                <option value="HIGH">🔴 High Impact</option>
                <option value="MEDIUM">🟡 Medium Impact</option>
                <option value="LOW">🟢 Low Impact</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-violet-500"
              >
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">
              Assignees ({selectedAssigneeIds.length}) (Active Members)
            </label>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-slate-850 border border-slate-750 min-h-[42px] max-h-24 overflow-y-auto">
                {selectedAssigneeIds.length === 0 ? (
                  <span className="text-slate-500 italic text-[11px]">Unassigned (Queue)</span>
                ) : (
                  selectedAssigneeIds.map(uid => {
                    const u = users.find(x => x.id === uid);
                    return (
                      <span
                        key={uid}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-violet-500/20 text-violet-300 border border-violet-500/30 text-[11px] font-semibold"
                      >
                        <img
                          src={u?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                          alt={u?.name || uid}
                          className="w-3.5 h-3.5 rounded-full object-cover"
                        />
                        <span className="truncate max-w-[120px]">{u?.name || uid}</span>
                        <button
                          type="button"
                          onClick={() => toggleAssignee(uid)}
                          className="text-slate-400 hover:text-rose-400 font-bold ml-0.5"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })
                )}
              </div>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    toggleAssignee(e.target.value);
                  }
                }}
                className="w-full px-3 py-1.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none text-xs"
              >
                <option value="">+ Tambah Assignee...</option>
                {activeUsers
                  .filter(u => !selectedAssigneeIds.includes(u.id))
                  .map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.jobTitle || u.department})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-bold transition-all shadow-md shadow-violet-500/20 disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting...' : 'Submit to CAB'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
