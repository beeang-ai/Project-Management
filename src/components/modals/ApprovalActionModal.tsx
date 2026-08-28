import React, { useState } from 'react';
import { X, CheckCircle, XCircle, RefreshCw, MessageSquare, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RequirementDocument, DocumentApprovalHistory } from '../../types';

interface ApprovalActionModalProps {
  document: RequirementDocument | null;
  step: DocumentApprovalHistory | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ApprovalActionModal: React.FC<ApprovalActionModalProps> = ({
  document,
  step,
  isOpen,
  onClose
}) => {
  const { processApproverDecision } = useApp();
  const [decision, setDecision] = useState<'APPROVED' | 'REJECTED' | 'REVISION_REQUIRED'>('APPROVED');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !document || !step) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await processApproverDecision(
        document.id,
        step.id,
        decision,
        comment.trim()
      );
      setComment('');
      onClose();
    } catch (err) {
      console.error('Error submitting approval decision:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-750 rounded-3xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-850/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Review & Sign-Off Document</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {document.documentNumber} ({document.version}) • Level {step.approvalLevel} Approval
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
          
          <div className="p-4 rounded-2xl bg-slate-850/60 border border-slate-800 space-y-1.5">
            <span className="text-[11px] text-slate-400 font-semibold block">Document Title</span>
            <div className="text-sm font-bold text-white">{document.title}</div>
            <div className="text-xs text-slate-400 pt-1 border-t border-slate-800 mt-2 flex items-center justify-between">
              <span>Author: {document.author}</span>
              <span>Submitted: {document.submittedAt ? new Date(document.submittedAt).toLocaleDateString('id-ID') : '-'}</span>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-2">Your Approval Decision *</label>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setDecision('APPROVED')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all text-center ${
                  decision === 'APPROVED'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                    : 'bg-slate-850 border-slate-750 text-slate-400 hover:text-white'
                }`}
              >
                <CheckCircle className="w-5 h-5 text-emerald-400" />
                <span>Approve</span>
              </button>

              <button
                type="button"
                onClick={() => setDecision('REVISION_REQUIRED')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all text-center ${
                  decision === 'REVISION_REQUIRED'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                    : 'bg-slate-850 border-slate-750 text-slate-400 hover:text-white'
                }`}
              >
                <RefreshCw className="w-5 h-5 text-amber-400" />
                <span>Revision Req</span>
              </button>

              <button
                type="button"
                onClick={() => setDecision('REJECTED')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all text-center ${
                  decision === 'REJECTED'
                    ? 'bg-rose-500/20 border-rose-500 text-rose-300 font-bold'
                    : 'bg-slate-850 border-slate-750 text-slate-400 hover:text-white'
                }`}
              >
                <XCircle className="w-5 h-5 text-rose-400" />
                <span>Reject</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Approver Comment / Feedback</label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Catatan persetujuan, rekomendasi teknis, atau poin revisi yang diwajibkan..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
            />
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
              className={`px-6 py-2 rounded-xl font-bold transition-all shadow-md disabled:opacity-50 ${
                decision === 'APPROVED' ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20' :
                decision === 'REVISION_REQUIRED' ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20' :
                'bg-rose-500 hover:bg-rose-400 text-white shadow-rose-500/20'
              }`}
            >
              {isSubmitting ? 'Recording Decision...' : `Submit ${decision}`}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
