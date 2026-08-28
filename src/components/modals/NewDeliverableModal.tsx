import React, { useState } from 'react';
import { X, PackageCheck, Calendar, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface NewDeliverableModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProjectId?: string | null;
}

export const NewDeliverableModal: React.FC<NewDeliverableModalProps> = ({
  isOpen,
  onClose,
  defaultProjectId
}) => {
  const { projects, currentUser, createDeliverable } = useApp();

  const [projectId, setProjectId] = useState(defaultProjectId || (projects[0]?.id || ''));
  const [deliverableName, setDeliverableName] = useState('');
  const [description, setDescription] = useState('');
  const [owner, setOwner] = useState(currentUser.name);
  const [plannedDate, setPlannedDate] = useState(new Date().toISOString().split('T')[0]);
  const [baselineDate, setBaselineDate] = useState(new Date().toISOString().split('T')[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliverableName.trim() || !projectId) return;

    setIsSubmitting(true);
    try {
      await createDeliverable({
        projectId,
        deliverableName: deliverableName.trim(),
        description: description.trim(),
        owner,
        plannedDate,
        baselineDate: baselineDate || plannedDate
      });

      setDeliverableName('');
      setDescription('');
      onClose();
    } catch (err) {
      console.error('Error creating deliverable:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-750 rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-850/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <PackageCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Create Project Deliverable</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Register key delivery item with baseline target dates for On-Time Deliverable KPI.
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
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-emerald-500"
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.code}: {p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Deliverable Name *</label>
            <input
              type="text"
              required
              value={deliverableName}
              onChange={(e) => setDeliverableName(e.target.value)}
              placeholder="e.g. Master Data Cleansing & Migration Template Package"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail cakupan deliverable, standar kualitas, dan kriteria acceptance..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Deliverable Owner (Lead)</label>
            <input
              type="text"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Planned Target Date *</label>
              <input
                type="date"
                required
                value={plannedDate}
                onChange={(e) => {
                  setPlannedDate(e.target.value);
                  if (!baselineDate) setBaselineDate(e.target.value);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Baseline Commitment Date *</label>
              <input
                type="date"
                required
                value={baselineDate}
                onChange={(e) => setBaselineDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-emerald-500"
              />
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
              className="px-6 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-all shadow-md shadow-emerald-500/20 disabled:opacity-50"
            >
              {isSubmitting ? 'Creating...' : 'Register Deliverable'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
