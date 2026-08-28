import React from 'react';
import { X, History, Clock, User, ShieldCheck, Tag, ArrowRight } from 'lucide-react';
import { KPIAuditLog, KPIConfiguration } from '../../types';

interface KPIAuditLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  kpi?: KPIConfiguration | null;
  auditLogs: KPIAuditLog[];
}

export const KPIAuditLogModal: React.FC<KPIAuditLogModalProps> = ({
  isOpen,
  onClose,
  kpi,
  auditLogs
}) => {
  if (!isOpen) return null;

  const filteredLogs = kpi
    ? auditLogs.filter(log => log.kpiId === kpi.id || log.kpiCode === kpi.kpiCode)
    : auditLogs;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-fade-in my-6">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                {kpi ? `Audit Trail: [${kpi.kpiCode}] ${kpi.kpiName}` : 'KPI Configuration Audit History'}
              </h2>
              <p className="text-xs text-slate-400">
                Riwayat perubahan konfigurasi, target, status, dan versioning master KPI
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content List */}
        <div className="p-6 max-h-[60vh] overflow-y-auto space-y-4">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              Belum ada riwayat audit trail untuk KPI ini.
            </div>
          ) : (
            filteredLogs.map(log => (
              <div 
                key={log.id} 
                className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase ${
                      log.action === 'CREATE' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                      log.action === 'UPDATE' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                      log.action === 'ARCHIVE' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' :
                      log.action === 'DUPLICATE' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' :
                      'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    }`}>
                      {log.action}
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-300">
                      [{log.kpiCode}]
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      Version {log.version || 1}
                    </span>
                  </div>

                  <span className="text-[10px] text-slate-500 font-mono">
                    {new Date(log.performedAt).toLocaleString('id-ID')}
                  </span>
                </div>

                <p className="text-xs text-slate-300">
                  {log.changedSummary}
                </p>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-900">
                  <span className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>Changed By: <strong className="text-slate-300 font-medium">{log.performedByName || 'Admin'}</strong></span>
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 flex justify-end bg-slate-950/50">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
