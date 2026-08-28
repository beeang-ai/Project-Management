import React, { useState } from 'react';
import { X, Download, Upload, FileText, CheckCircle2, AlertTriangle, FileCode } from 'lucide-react';
import { KPIConfiguration } from '../../types';
import { 
  exportKPIConfigurationsJSON, 
  exportKPIConfigurationsCSV, 
  parseAndValidateKPIImportJSON, 
  parseAndValidateKPIImportCSV 
} from '../../services/kpiConfigService';

interface KPIImportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  configs: KPIConfiguration[];
  onImport: (newConfigs: KPIConfiguration[]) => Promise<{ success: boolean; importedCount: number; message: string }>;
}

export const KPIImportExportModal: React.FC<KPIImportExportModalProps> = ({
  isOpen,
  onClose,
  configs,
  onImport
}) => {
  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');
  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json');
  const [fileContent, setFileContent] = useState('');
  const [validationResult, setValidationResult] = useState<{ validConfigs: KPIConfiguration[]; errors: string[] } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ success: boolean; text: string } | null>(null);

  if (!isOpen) return null;

  const handleDownloadExport = (format: 'json' | 'csv') => {
    const dataStr = format === 'json' ? exportKPIConfigurationsJSON(configs) : exportKPIConfigurationsCSV(configs);
    const mimeType = format === 'json' ? 'application/json' : 'text/csv;charset=utf-8;';
    const filename = `beeang_kpi_configurations_${new Date().toISOString().split('T')[0]}.${format}`;

    const blob = new Blob([dataStr], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFeedbackMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const isCSV = file.name.endsWith('.csv');
    setImportFormat(isCSV ? 'csv' : 'json');

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setFileContent(text);
      validateContent(text, isCSV ? 'csv' : 'json');
    };
    reader.readAsText(file);
  };

  const validateContent = (content: string, format: 'json' | 'csv') => {
    if (!content.trim()) {
      setValidationResult(null);
      return;
    }

    const res = format === 'json' 
      ? parseAndValidateKPIImportJSON(content, configs)
      : parseAndValidateKPIImportCSV(content, configs);

    setValidationResult(res);
  };

  const handleExecuteImport = async () => {
    if (!validationResult || validationResult.validConfigs.length === 0) return;

    setIsProcessing(true);
    setFeedbackMsg(null);
    try {
      const result = await onImport(validationResult.validConfigs);
      setFeedbackMsg({
        success: result.success,
        text: result.message
      });
      if (result.success) {
        setFileContent('');
        setValidationResult(null);
      }
    } catch (err: any) {
      setFeedbackMsg({
        success: false,
        text: err?.message || 'Gagal mengimpor konfigurasi KPI.'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-fade-in my-6">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Import & Export KPI Configuration
              </h2>
              <p className="text-xs text-slate-400">
                Ekspor dan impor master konfigurasi KPI dalam format JSON atau CSV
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

        {/* Tab Selector */}
        <div className="flex border-b border-slate-800">
          <button
            onClick={() => { setActiveTab('export'); setFeedbackMsg(null); }}
            className={`flex-1 py-3 text-xs font-bold border-b-2 transition-colors flex items-center justify-center gap-2 ${
              activeTab === 'export' ? 'text-amber-400 border-amber-400 bg-amber-500/5' : 'text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Export Configuration ({configs.length} items)</span>
          </button>

          <button
            onClick={() => { setActiveTab('import'); setFeedbackMsg(null); }}
            className={`flex-1 py-3 text-xs font-bold border-b-2 transition-colors flex items-center justify-center gap-2 ${
              activeTab === 'import' ? 'text-amber-400 border-amber-400 bg-amber-500/5' : 'text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Import Configuration</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {feedbackMsg && (
            <div className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 ${
              feedbackMsg.success ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
            }`}>
              {feedbackMsg.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />}
              <span>{feedbackMsg.text}</span>
            </div>
          )}

          {activeTab === 'export' ? (
            <div className="space-y-4">
              <p className="text-xs text-slate-300">
                Unduh seluruh master data KPI Configuration yang aktif saat ini. Anda dapat menggunakan file ini sebagai backup atau mentransfernya ke sistem lain.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-center hover:border-slate-700 transition-colors">
                  <div className="w-10 h-10 mx-auto rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
                    <FileCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">JSON Format</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">Struktur data lengkap dengan semua metadata.</p>
                  </div>
                  <button
                    onClick={() => handleDownloadExport('json')}
                    className="w-full py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .JSON</span>
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-center hover:border-slate-700 transition-colors">
                  <div className="w-10 h-10 mx-auto rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">CSV Format (Excel)</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">Kompatibel dengan Microsoft Excel & Google Sheets.</p>
                  </div>
                  <button
                    onClick={() => handleDownloadExport('csv')}
                    className="w-full py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .CSV</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-slate-300 text-xs font-semibold mb-2">
                  Upload JSON / CSV KPI File
                </label>
                <input
                  type="file"
                  accept=".json,.csv"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-amber-500/20 file:text-amber-300 hover:file:bg-amber-500/30 file:cursor-pointer"
                />
              </div>

              {/* Validation Summary */}
              {validationResult && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Valid items to import:</span>
                      <strong className="text-emerald-400 font-mono">{validationResult.validConfigs.length} configurations</strong>
                    </div>

                    {validationResult.errors.length > 0 && (
                      <div className="pt-2 border-t border-slate-850 space-y-1">
                        <span className="text-rose-400 font-bold block text-[11px]">Errors & Warnings ({validationResult.errors.length}):</span>
                        <div className="max-h-24 overflow-y-auto space-y-1 text-[11px] text-rose-300/90 font-mono">
                          {validationResult.errors.map((err, idx) => (
                            <div key={idx}>• {err}</div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {validationResult.validConfigs.length > 0 && (
                    <button
                      onClick={handleExecuteImport}
                      disabled={isProcessing}
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{isProcessing ? 'Processing Import...' : `Import ${validationResult.validConfigs.length} KPI Configurations`}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 flex justify-end bg-slate-950/50">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
