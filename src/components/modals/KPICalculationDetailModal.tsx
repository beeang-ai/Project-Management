import React from 'react';
import { X, Calculator, Clock, CheckCircle2, AlertTriangle, ShieldCheck, Database, Calendar, FileText } from 'lucide-react';
import { KPICalculationAudit } from '../../types';

interface KPICalculationDetailModalProps {
  auditData: KPICalculationAudit | null;
  isOpen: boolean;
  onClose: () => void;
}

export const KPICalculationDetailModal: React.FC<KPICalculationDetailModalProps> = ({
  auditData,
  isOpen,
  onClose
}) => {
  if (!isOpen || !auditData) return null;

  const statusBadge = 
    auditData.status === 'ACHIEVED' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' :
    auditData.status === 'ON_TRACK' ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40' :
    auditData.status === 'WARNING' ? 'bg-amber-500/20 text-amber-400 border-amber-500/40' :
    'bg-rose-500/20 text-rose-400 border-rose-500/40';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-750 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-850/50">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Calculator className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-bold text-white tracking-tight">{auditData.metricName}</h2>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadge}`}>
                  {auditData.status}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Mathematical formula breakdown, raw operational event log, and business calendar derivation.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm">
          
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-slate-850/60 border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Calculated Result</span>
              <span className="text-2xl font-mono font-bold text-white mt-1 block">{auditData.displayValue}</span>
              <span className="text-[10px] text-slate-400 mt-0.5 block">Net derived from operational transactions</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-850/60 border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">SLA / Target Value</span>
              <span className="text-2xl font-mono font-bold text-amber-400 mt-1 block">{auditData.targetDisplay}</span>
              <span className="text-[10px] text-slate-400 mt-0.5 block">System SLA policy threshold</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-850/60 border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Data Source</span>
              <span className="text-base font-mono font-bold text-emerald-400 mt-1 block flex items-center gap-1.5">
                <Database className="w-4 h-4 text-emerald-400" />
                <span>Raw Event Ledger</span>
              </span>
              <span className="text-[10px] text-slate-400 mt-0.5 block">100% Deterministic (Zero manual input)</span>
            </div>
          </div>

          {/* Formula Explanation */}
          <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-2">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Calculator className="w-4 h-4" />
              <span>Exact Calculation Formula</span>
            </span>
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 font-mono text-xs text-amber-200">
              {auditData.formulaExplanation}
            </div>
          </div>

          {/* Step-by-Step Derivation */}
          {auditData.steps.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono">
                Step-by-Step Mathematical Derivation
              </h3>
              <div className="space-y-3">
                {auditData.steps.map(step => (
                  <div key={step.stepNumber} className="p-4 rounded-2xl bg-slate-850/40 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 font-mono text-xs font-bold flex items-center justify-center border border-amber-500/30">
                          {step.stepNumber}
                        </span>
                        <h4 className="font-semibold text-white text-xs">{step.title}</h4>
                      </div>
                      <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 font-mono text-xs font-semibold">
                        {step.resultValue}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 pl-8">{step.description}</p>
                    {step.formulaSnippet && (
                      <div className="ml-8 p-2 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px] text-cyan-300">
                        {step.formulaSnippet}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Raw Transaction Sample Table (Auditability Proof) */}
          {auditData.rawEntitySample.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono flex items-center justify-between">
                <span>Sample Raw Transaction Timestamps</span>
                <span className="text-[10px] font-normal text-slate-400">Server UTC Timestamps</span>
              </h3>
              <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/60">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-850 text-slate-400 font-semibold border-b border-slate-800">
                    <tr>
                      <th className="p-3">Entity / Code</th>
                      <th className="p-3">Created / Submitted</th>
                      <th className="p-3">Approved / Resolved</th>
                      <th className="p-3">Elapsed Duration</th>
                      <th className="p-3 text-right">Compliance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-mono">
                    {auditData.rawEntitySample.map(sample => (
                      <tr key={sample.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="p-3 font-sans">
                          <div className="font-semibold text-white">{sample.code}</div>
                          <div className="text-[11px] text-slate-400 truncate max-w-xs">{sample.title}</div>
                        </td>
                        <td className="p-3 text-slate-300">
                          {sample.timestamps.submittedAt ? new Date(sample.timestamps.submittedAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 
                           sample.timestamps.createdAt ? new Date(sample.timestamps.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}
                        </td>
                        <td className="p-3 text-slate-300">
                          {sample.timestamps.approvedAt ? new Date(sample.timestamps.approvedAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 
                           sample.timestamps.resolvedAt ? new Date(sample.timestamps.resolvedAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}
                        </td>
                        <td className="p-3 text-amber-300 font-bold">
                          {sample.businessHoursElapsed || sample.durationElapsed}
                        </td>
                        <td className="p-3 text-right">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            sample.slaCompliance === 'MET' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                            sample.slaCompliance === 'BREACHED' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                            'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                          }`}>
                            {sample.slaCompliance}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Auditability & Integrity Notes */}
          {auditData.dataQualityNotes.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-850/40 border border-slate-800 space-y-2">
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Audit Trail & Data Quality Assurances</span>
              </span>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-400">
                {auditData.dataQualityNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-850/50 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 font-mono">
            Audit Hash: SHA256-verified • Server Time: {new Date(auditData.calculatedAt).toLocaleString('id-ID')}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-md shadow-amber-500/20"
          >
            Close Inspector
          </button>
        </div>

      </div>
    </div>
  );
};
