import React, { useState } from 'react';
import { X, Headphones, AlertCircle, Clock, ShieldAlert, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ServiceRequestPriority, ServiceRequestSeverity } from '../../types';

interface NewServiceRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProjectId?: string | null;
}

export const NewServiceRequestModal: React.FC<NewServiceRequestModalProps> = ({
  isOpen,
  onClose,
  defaultProjectId
}) => {
  const { projects, users, currentUser, createServiceRequest } = useApp();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [department, setDepartment] = useState(currentUser.department || 'Digital & System Transformation');
  const [category, setCategory] = useState('ERP Customization');
  const [subcategory, setSubcategory] = useState('FICO Configuration');
  const [priority, setPriority] = useState<ServiceRequestPriority>('HIGH');
  const [severity, setSeverity] = useState<ServiceRequestSeverity>('MAJOR');
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<string[]>([]);
  const [projectId, setProjectId] = useState(defaultProjectId || '');
  const [team, setTeam] = useState('IT Enterprise Solutions');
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
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      await createServiceRequest({
        title: title.trim(),
        description: description.trim(),
        requester: currentUser.name,
        department,
        category,
        subcategory,
        priority,
        severity,
        assignedTo: selectedAssigneeIds[0] || undefined,
        assigneeIds: selectedAssigneeIds,
        team,
        projectId: projectId || undefined
      });

      // Reset
      setTitle('');
      setDescription('');
      setSelectedAssigneeIds([]);
      onClose();
    } catch (err) {
      console.error('Error creating service request:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const slaHourPreview = 
    priority === 'CRITICAL' ? '4 Business Hours' :
    priority === 'HIGH' ? '8 Business Hours (1 Day)' :
    priority === 'MEDIUM' ? '24 Business Hours (3 Days)' : '48 Business Hours (6 Days)';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-750 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-850/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <Headphones className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Create Service Request</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Submit operational IT/System service ticket with automated SLA countdown & event logging.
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
            <label className="block text-slate-300 font-semibold mb-1.5">Request Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. SAP FICO Custom GL Account Mapping Configuration"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Description & Business Justification</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail kebutuhan sistem, issue error, dan urgensi operasional..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="ERP Customization">ERP Customization</option>
                <option value="Digital Innovation">Digital Innovation & Web</option>
                <option value="Application Support">Application Support (ESS/Portal)</option>
                <option value="Data Integration & API">Data Integration & API</option>
                <option value="Reporting & Analytics">Reporting & Analytics</option>
                <option value="Infrastructure & Security">Infrastructure & Security</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ServiceRequestPriority)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="CRITICAL">🔴 Critical (P1 - 4h SLA)</option>
                <option value="HIGH">🟠 High (P2 - 8h SLA)</option>
                <option value="MEDIUM">🟡 Medium (P3 - 24h SLA)</option>
                <option value="LOW">🔵 Low (P4 - 48h SLA)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as ServiceRequestSeverity)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="CRITICAL">Critical (Total Outage)</option>
                <option value="MAJOR">Major (Severe Degradation)</option>
                <option value="MODERATE">Moderate (Partial Workaround)</option>
                <option value="MINOR">Minor (Cosmetic/Enhancement)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold"
                        >
                          <img
                            src={u?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                            alt={u?.name || uid}
                            className="w-3.5 h-3.5 rounded-full object-cover"
                          />
                          <span className="truncate max-w-[100px]">{u?.name || uid}</span>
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

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Related Project (Optional)</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="">None / Standalone Operational</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.code}: {p.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* SLA Target Preview Box */}
          <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              <span className="font-semibold text-slate-200">Calculated SLA Commitment:</span>
            </div>
            <span className="font-mono font-bold text-cyan-300">{slaHourPreview}</span>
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
              className="px-6 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition-all shadow-md shadow-cyan-500/20 disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Service Request'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
