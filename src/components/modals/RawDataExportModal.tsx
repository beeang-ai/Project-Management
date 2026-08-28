import React, { useState } from 'react';
import { X, Download, FileSpreadsheet, Database, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { exportRawData } from '../../services/exportService';

interface RawDataExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RawDataExportModal: React.FC<RawDataExportModalProps> = ({
  isOpen,
  onClose
}) => {
  const appData = useApp();
  const [selectedDataset, setSelectedDataset] = useState<'service_requests' | 'projects' | 'tasks' | 'deliverables' | 'change_requests' | 'requirement_documents' | 'approval_history' | 'meetings' | 'activity_logs'>('service_requests');
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [isExporting, setIsExporting] = useState(false);

  if (!isOpen) return null;

  const datasetOptions = [
    { key: 'service_requests', label: 'Service Requests', count: appData.serviceRequests.length, desc: 'Lifecycle timestamps, SLAs, priorities, resolutions' },
    { key: 'projects', label: 'Projects & Milestones', count: appData.projects.length, desc: 'Accomplishment raw data, budgets, manager IDs' },
    { key: 'tasks', label: 'Tasks & Action Items', count: appData.tasks.length, desc: 'Estimated vs actual hours, due dates, sources' },
    { key: 'deliverables', label: 'Project Deliverables', count: appData.deliverables.length, desc: 'Baseline vs actual dates, quality & acceptance' },
    { key: 'change_requests', label: 'Change Requests (CR)', count: appData.changeRequests.length, desc: 'Cost & timeline impacts, CAB approval history' },
    { key: 'requirement_documents', label: 'Requirement Documents', count: appData.requirementDocuments.length, desc: 'BRD/FSD/TSD immutable versions & timestamps' },
    { key: 'approval_history', label: 'Document Approval History', count: appData.documentApprovalHistories.length, desc: 'Multi-level approvers, response times, decisions' },
    { key: 'meetings', label: 'Meetings & Sync Ledger', count: appData.meetings.length, desc: 'Action items linkage, meeting durations' },
    { key: 'activity_logs', label: 'Generic Event Logs (Full Audit)', count: appData.genericStatusHistories.length, desc: 'Centralized immutable transition ledger' },
  ] as const;

  const handleExport = () => {
    setIsExporting(true);
    try {
      exportRawData(
        selectedDataset,
        {
          serviceRequests: appData.serviceRequests,
          projects: appData.projects,
          tasks: appData.tasks,
          deliverables: appData.deliverables,
          changeRequests: appData.changeRequests,
          requirementDocuments: appData.requirementDocuments,
          approvalHistories: appData.documentApprovalHistories,
          meetings: appData.meetings,
          activityLogs: appData.genericStatusHistories
        },
        format
      );
    } catch (err) {
      console.error('Export error:', err);
    } finally {
      setIsExporting(false);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-750 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-850/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Export Operational Raw Data</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Download structured server timestamped datasets for Power BI, Excel, or Corporate Analytics.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
          
          <div>
            <label className="block text-slate-300 font-semibold mb-2">Select Dataset to Export *</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {datasetOptions.map(opt => {
                const isSelected = selectedDataset === opt.key;
                return (
                  <button
                    type="button"
                    key={opt.key}
                    onClick={() => setSelectedDataset(opt.key)}
                    className={`p-3 rounded-2xl text-left border transition-all ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500/40 shadow-sm'
                        : 'bg-slate-850/60 border-slate-750 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-bold ${isSelected ? 'text-amber-400' : 'text-white'}`}>{opt.label}</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-mono text-[10px]">
                        {opt.count} rows
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-2">Export File Format</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormat('csv')}
                className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-semibold transition-all ${
                  format === 'csv'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                    : 'bg-slate-850 border-slate-750 text-slate-400 hover:text-white'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>CSV (Excel & Power BI)</span>
              </button>

              <button
                type="button"
                onClick={() => setFormat('json')}
                className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-semibold transition-all ${
                  format === 'json'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                    : 'bg-slate-850 border-slate-750 text-slate-400 hover:text-white'
                }`}
              >
                <Database className="w-4 h-4" />
                <span>JSON (API / DB Migration)</span>
              </button>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-850/50 flex items-center justify-between">
          <span className="text-[11px] text-slate-400 font-mono">
            {datasetOptions.find(d => d.key === selectedDataset)?.count} rows ready for export
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="px-6 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-all shadow-md shadow-amber-500/20 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'Exporting...' : 'Download Raw Data'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
