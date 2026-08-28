import React, { useState } from 'react';
import { FolderPlus, X, Layers, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Milestone } from '../../types';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({ isOpen, onClose }) => {
  const { createProject, users, currentUser, categories } = useApp();

  const activeCategories = categories.filter(c => c.status === 'ACTIVE');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(activeCategories[0]?.name || 'Digital Transformation');
  const [startDate, setStartDate] = useState('2026-09-01');
  const [targetEndDate, setTargetEndDate] = useState('2026-12-31');
  const [budget, setBudget] = useState(250000000);
  const [managerId, setManagerId] = useState(currentUser.id);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([currentUser.id]);
  
  // Milestones builder
  const [milestones, setMilestones] = useState<{ title: string; targetDate: string; weight: number }[]>([
    { title: 'Phase 1: Architecture & Design Sign-off', targetDate: '2026-09-30', weight: 30 },
    { title: 'Phase 2: Development & Integration Testing', targetDate: '2026-11-15', weight: 40 },
    { title: 'Phase 3: Production Go-Live & Handover', targetDate: '2026-12-31', weight: 30 },
  ]);

  if (!isOpen) return null;

  const toggleMember = (uid: string) => {
    if (selectedMemberIds.includes(uid)) {
      if (selectedMemberIds.length > 1) {
        setSelectedMemberIds(selectedMemberIds.filter(id => id !== uid));
      }
    } else {
      setSelectedMemberIds([...selectedMemberIds, uid]);
    }
  };

  const handleAddMilestone = () => {
    setMilestones([...milestones, { title: 'New Milestone', targetDate: targetEndDate, weight: 10 }]);
  };

  const handleRemoveMilestone = (index: number) => {
    setMilestones(milestones.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const projectMilestones: Milestone[] = milestones.map((m, idx) => ({
      id: `ms-new-${Date.now()}-${idx}`,
      projectId: '',
      title: m.title,
      targetDate: m.targetDate,
      status: 'PENDING',
      weightPercentage: m.weight,
    }));

    const finalMemberIds = Array.from(new Set([managerId, ...selectedMemberIds]));

    const members = finalMemberIds.map(uid => ({
      userId: uid,
      role: uid === managerId ? 'Project Manager' : 'Core Team Member',
      joinedAt: startDate,
    }));

    createProject({
      code: code.trim() || `PRJ-${Math.floor(100 + Math.random() * 900)}`,
      name: name.trim(),
      description: description.trim(),
      category,
      startDate,
      targetEndDate,
      budget,
      managerId,
      members,
      milestones: projectMilestones,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-2xl rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
              <FolderPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Create New Project</h2>
              <p className="text-[11px] text-slate-400">Inisialisasi inisiatif proyek baru dengan milestone dan budget tracking.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Project Code *</label>
              <input
                type="text"
                placeholder="e.g. ERP-NEXT"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono uppercase focus:outline-none focus:border-amber-400"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-300 mb-1">Project Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Supply Chain Automation Platform"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
              >
                {activeCategories.map(cat => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name} ({cat.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Project Manager</label>
              <select
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
              >
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Budget (IDR)</label>
              <input
                type="number"
                step="5000000"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* Project Team Members (Multiple Contributors) */}
          <div>
            <label className="block font-semibold text-slate-300 mb-1">
              Project Members / Collaborators ({selectedMemberIds.length})
            </label>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-slate-900 border border-slate-700 min-h-[42px]">
                {selectedMemberIds.map(uid => {
                  const u = users.find(x => x.id === uid);
                  return (
                    <span
                      key={uid}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/30 text-[11px] font-semibold"
                    >
                      <img
                        src={u?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                        alt={u?.name || uid}
                        className="w-3.5 h-3.5 rounded-full object-cover"
                      />
                      <span className="truncate max-w-[120px]">{u?.name || uid}</span>
                      {selectedMemberIds.length > 1 && (
                        <button
                          type="button"
                          onClick={() => toggleMember(uid)}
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
                    toggleMember(e.target.value);
                  }
                }}
                className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none text-xs"
              >
                <option value="">+ Tambah Member Project...</option>
                {users
                  .filter(u => !selectedMemberIds.includes(u.id))
                  .map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.jobTitle || u.department})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Target End Date</label>
              <input
                type="date"
                value={targetEndDate}
                onChange={(e) => setTargetEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Description</label>
            <textarea
              rows={2}
              placeholder="Deskripsi tujuan proyek, ruang lingkup, dan impact bisnis..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* Milestones Builder */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-200 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                <span>Project Milestones & Weight %</span>
              </label>
              <button
                type="button"
                onClick={handleAddMilestone}
                className="text-[11px] text-amber-400 font-bold hover:underline"
              >
                + Add Milestone
              </button>
            </div>

            <div className="space-y-2">
              {milestones.map((ms, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={ms.title}
                    onChange={(e) => {
                      const updated = [...milestones];
                      updated[idx].title = e.target.value;
                      setMilestones(updated);
                    }}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none"
                  />
                  <input
                    type="date"
                    value={ms.targetDate}
                    onChange={(e) => {
                      const updated = [...milestones];
                      updated[idx].targetDate = e.target.value;
                      setMilestones(updated);
                    }}
                    className="w-32 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none"
                  />
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={ms.weight}
                      onChange={(e) => {
                        const updated = [...milestones];
                        updated[idx].weight = Number(e.target.value);
                        setMilestones(updated);
                      }}
                      className="w-14 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-center focus:outline-none"
                    />
                    <span className="text-slate-400">%</span>
                  </div>
                  {milestones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMilestone(idx)}
                      className="p-1.5 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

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
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
