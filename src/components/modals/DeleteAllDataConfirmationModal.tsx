import React, { useState } from 'react';
import { 
  X, AlertOctagon, ShieldAlert, AlertTriangle, CheckCircle2, 
  Trash2, RotateCcw, Database, Layers, ArrowRight, ShieldCheck
} from 'lucide-react';
import { DataResetSummary } from '../../types';

interface DeleteAllDataConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: () => Promise<DataResetSummary>;
}

export const DeleteAllDataConfirmationModal: React.FC<DeleteAllDataConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirmDelete,
}) => {
  const [step, setStep] = useState<'WARNING' | 'TYPE_CONFIRM' | 'SUMMARY'>('WARNING');
  const [typedPhrase, setTypedPhrase] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [summaryResult, setSummaryResult] = useState<DataResetSummary | null>(null);

  if (!isOpen) return null;

  const handleExecute = async () => {
    if (typedPhrase.trim() !== 'DELETE ALL DATA') return;
    setIsDeleting(true);
    try {
      const summary = await onConfirmDelete();
      setSummaryResult(summary);
      setStep('SUMMARY');
    } catch (err: any) {
      alert(`Gagal menghapus data: ${err?.message || 'Error'}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleFinish = () => {
    setStep('WARNING');
    setTypedPhrase('');
    setSummaryResult(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-lg rounded-3xl bg-slate-900 border border-rose-500/40 p-6 space-y-5 shadow-2xl shadow-rose-950/30">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                {step === 'SUMMARY' ? 'Data Deletion Complete' : 'Permanently Delete All Data'}
              </h3>
              <span className="text-[10px] font-mono uppercase font-bold text-rose-400">
                Zero Business Data • Admin Action
              </span>
            </div>
          </div>
          {step !== 'SUMMARY' && (
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* STEP 1: WARNING */}
        {step === 'WARNING' && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/30 space-y-2 text-rose-200">
              <div className="flex items-center gap-2 font-bold text-rose-400">
                <AlertTriangle className="w-4 h-4" />
                <span>Destructive Operation Alert</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Tindakan ini akan menghapus <strong>SELURUH MASTER DATA</strong> dan <strong>TRANSACTION DATA</strong> secara permanen dari sistem BeeAng Project Management.
              </p>
            </div>

            <div className="space-y-2 bg-slate-950 p-4 rounded-2xl border border-slate-800 text-[11px]">
              <span className="font-bold text-slate-300 block">Tabel & Data yang Akan Dikosongkan:</span>
              <ul className="space-y-1 text-slate-400 list-disc list-inside">
                <li><strong>Master Data</strong>: Master Members, Project Categories, KPI Configurations, Meeting Integrations</li>
                <li><strong>Transactions</strong>: Projects, Project Members, Milestones, Tasks, Subtasks, Comments, Attachments</li>
                <li><strong>Operations</strong>: Meetings, Meeting Action Items, Decisions, Participants, Teams Sync Records</li>
                <li><strong>KPI Entities</strong>: Service Requests, Deliverables, Change Requests, Requirements, Approvals</li>
                <li><strong>Auditing & History</strong>: Daily Check-Ins, Check-Outs, Audit Logs, Generic Status Histories, KPI Results</li>
              </ul>
            </div>

            <p className="text-slate-400 text-[11px] leading-relaxed">
              Setelah selesai, seluruh dashboard akan menampilkan status kosong (<strong>0 records</strong>) dan <strong>TIDAK AKAN</strong> memunculkan data sampel/demo.
            </p>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-750 font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => setStep('TYPE_CONFIRM')}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1.5 shadow-md shadow-rose-600/30"
              >
                <span>Lanjutkan ke Konfirmasi</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: TYPE CONFIRM */}
        {step === 'TYPE_CONFIRM' && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px] space-y-1">
              <span className="font-bold flex items-center gap-1.5 text-amber-300">
                <ShieldAlert className="w-4 h-4" />
                <span>Konfirmasi Akhir Diperlukan</span>
              </span>
              <p className="text-slate-300">
                Ketik teks <code className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 font-mono font-bold">DELETE ALL DATA</code> persis di bawah ini untuk membuka tombol eksekusi permanen:
              </p>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1 text-[11px]">
                Ketik "DELETE ALL DATA" di bawah:
              </label>
              <input
                type="text"
                placeholder="DELETE ALL DATA"
                value={typedPhrase}
                onChange={(e) => setTypedPhrase(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-rose-500/50 text-white font-mono text-xs focus:outline-none focus:border-rose-400 uppercase tracking-wider"
                autoFocus
              />
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setStep('WARNING')}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-750 font-semibold"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={typedPhrase.trim() !== 'DELETE ALL DATA' || isDeleting}
                onClick={handleExecute}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold flex items-center gap-1.5 shadow-lg shadow-rose-600/30 transition-all"
              >
                <Trash2 className={`w-3.5 h-3.5 ${isDeleting ? 'animate-spin' : ''}`} />
                <span>{isDeleting ? 'Deleting All Data...' : 'PERMANENTLY DELETE ALL DATA'}</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: SUMMARY RESULT */}
        {step === 'SUMMARY' && summaryResult && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>All Business Data Deleted Successfully</span>
              </div>
              <p className="text-[11px] text-slate-300">
                Seluruh data operasional, master, transaksi, dan riwayat integrasi telah dikosongkan.
              </p>
            </div>

            {/* Breakdown Stats */}
            <div className="grid grid-cols-2 gap-3 font-mono">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase block">Master Records Deleted</span>
                <span className="text-base font-bold text-white mt-0.5 block">{summaryResult.masterRecordsDeleted}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase block">Transaction Records Deleted</span>
                <span className="text-base font-bold text-white mt-0.5 block">{summaryResult.transactionRecordsDeleted}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase block">History Records Deleted</span>
                <span className="text-base font-bold text-white mt-0.5 block">{summaryResult.historyRecordsDeleted}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase block">Remaining Business Data</span>
                <span className="text-base font-bold text-emerald-400 mt-0.5 block">0 (Zero)</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Zero Sample Fallback Active</span>
              </div>
              <p>
                Sistem tidak akan menampilkan mock atau sample data. Untuk menambahkan data sampel, gunakan opsi <strong>Reset with Sample Data</strong>.
              </p>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={handleFinish}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20"
              >
                Selesai & Refresh View
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
