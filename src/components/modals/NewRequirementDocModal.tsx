import React, { useState } from 'react';
import { X, FileText, Send, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RequirementDocType } from '../../types';

interface NewRequirementDocModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProjectId?: string | null;
}

export const NewRequirementDocModal: React.FC<NewRequirementDocModalProps> = ({
  isOpen,
  onClose,
  defaultProjectId
}) => {
  const { projects, users, currentUser, createRequirementDocument, submitDocumentForApproval } = useApp();

  const [projectId, setProjectId] = useState(defaultProjectId || (projects[0]?.id || ''));
  const [documentType, setDocumentType] = useState<RequirementDocType>('BRD');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [owner, setOwner] = useState(currentUser.name);
  const [autoSubmit, setAutoSubmit] = useState(true);
  const [selectedApproverIds, setSelectedApproverIds] = useState<string[]>(['user-mgmt']);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !projectId) return;

    setIsSubmitting(true);
    try {
      const doc = await createRequirementDocument({
        projectId,
        documentType,
        title: title.trim(),
        owner,
        author: currentUser.name,
        summary: summary.trim()
      });

      if (autoSubmit && selectedApproverIds.length > 0) {
        const approverList = selectedApproverIds.map((id, index) => {
          const user = users.find(u => u.id === id);
          return {
            id,
            name: user?.name || 'Approver',
            role: user?.jobTitle || 'Reviewer',
            level: index + 1
          };
        });

        await submitDocumentForApproval(doc.id, approverList);
      }

      setTitle('');
      setSummary('');
      onClose();
    } catch (err) {
      console.error('Error creating requirement doc:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleApprover = (id: string) => {
    if (selectedApproverIds.includes(id)) {
      setSelectedApproverIds(prev => prev.filter(x => x !== id));
    } else {
      setSelectedApproverIds(prev => [...prev, id]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-750 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-850/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Create Requirement Document</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Draft BRD, FSD, or TSD with immutable versioning and multi-level approval history.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Document Type</label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value as RequirementDocType)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="BRD">BRD (Business Req)</option>
                <option value="FSD">FSD (Functional Spec)</option>
                <option value="TSD">TSD (Technical Spec)</option>
                <option value="SRS">SRS (Software Req)</option>
                <option value="SOW">SOW (Scope of Work)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1.5">Project *</label>
              <select
                required
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white focus:outline-none focus:border-indigo-500"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.code}: {p.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Document Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Business Requirement Document: Core Financials & SAP S/4HANA Integration"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Executive Summary</label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Ringkasan spesifikasi, tujuan bisnis, dan acceptance criteria dokumen..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>

          {/* Submission and Approvers Option */}
          <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSubmit}
                  onChange={(e) => setAutoSubmit(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-indigo-500 focus:ring-0"
                />
                <span className="font-bold text-slate-200">Submit immediately for Formal Approval</span>
              </label>
              <span className="text-[11px] text-indigo-300 font-mono">Starts SLA timer (approved_at - submitted_at)</span>
            </div>

            {autoSubmit && (
              <div className="space-y-2 pt-2 border-t border-indigo-500/20">
                <span className="text-[11px] text-slate-400 block font-semibold">Select Sequential Approvers:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {users.map(u => {
                    const isSelected = selectedApproverIds.includes(u.id);
                    return (
                      <button
                        type="button"
                        key={u.id}
                        onClick={() => toggleApprover(u.id)}
                        className={`p-2.5 rounded-xl text-left border flex items-center justify-between transition-all ${
                          isSelected 
                            ? 'bg-indigo-500/20 border-indigo-500/40 text-white font-semibold' 
                            : 'bg-slate-850 border-slate-750 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="truncate">
                          <div className="truncate text-xs">{u.name}</div>
                          <div className="text-[10px] text-slate-500 truncate">{u.jobTitle}</div>
                        </div>
                        {isSelected && <UserCheck className="w-4 h-4 text-indigo-400 flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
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
              className="px-6 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold transition-all shadow-md shadow-indigo-500/20 disabled:opacity-50"
            >
              {isSubmitting ? 'Processing...' : autoSubmit ? 'Create & Submit for Sign-off' : 'Save as Draft'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
