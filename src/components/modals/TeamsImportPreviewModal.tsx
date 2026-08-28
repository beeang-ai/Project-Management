import React, { useState, useEffect } from 'react';
import { 
  X, Video, Calendar, Clock, RefreshCw, CheckCircle2, AlertTriangle, 
  ExternalLink, Users, ShieldAlert, ArrowRight, ShieldCheck, Check, Filter
} from 'lucide-react';
import { 
  TeamsImportPeriod, TeamsImportPreviewResult, TeamsImportPreviewItem, 
  TeamsIntegrationConfig 
} from '../../types';
import { teamsSyncService, calculatePeriodDates } from '../../services/teamsSyncService';

interface TeamsImportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  teamsConfig: TeamsIntegrationConfig;
  onExecuteImport: (selectedItems: TeamsImportPreviewItem[]) => Promise<{ success: boolean; message: string }>;
}

export const TeamsImportPreviewModal: React.FC<TeamsImportPreviewModalProps> = ({
  isOpen,
  onClose,
  teamsConfig,
  onExecuteImport
}) => {
  const [period, setPeriod] = useState<TeamsImportPeriod>('THIS_MONTH');
  const [customStart, setCustomStart] = useState(new Date().toISOString().split('T')[0]);
  const [customEnd, setCustomEnd] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
  );
  const [directToken, setDirectToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [previewResult, setPreviewResult] = useState<TeamsImportPreviewResult | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isImporting, setIsImporting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ success: boolean; text: string } | null>(null);

  // Fetch preview on open or period change
  const handleLoadPreview = async () => {
    setIsLoading(true);
    setFeedbackMsg(null);
    try {
      const res = await teamsSyncService.previewTeamsMeetings(
        teamsConfig.userId,
        period,
        [],
        customStart,
        customEnd,
        directToken
      );
      setPreviewResult(res);
      // Select all non-cancelled by default
      const initialSelected = new Set<string>();
      res.meetings.forEach(m => {
        if (!m.isCancelled) initialSelected.add(m.id);
      });
      setSelectedIds(initialSelected);
    } catch (err: any) {
      setPreviewResult({
        success: false,
        message: err?.message || 'Gagal memuat preview kalender Microsoft Teams.',
        accountEmail: teamsConfig.accountEmail,
        periodLabel: 'Custom',
        startDate: '',
        endDate: '',
        totalEventsFound: 0,
        teamsMeetingsFound: 0,
        alreadyImportedCount: 0,
        newMeetingsCount: 0,
        cancelledCount: 0,
        meetings: [],
        errorCategory: 'NETWORK_ERROR'
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      handleLoadPreview();
    } else {
      setPreviewResult(null);
      setFeedbackMsg(null);
    }
  }, [isOpen, period]);

  if (!isOpen) return null;

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (!previewResult) return;
    if (selectedIds.size === previewResult.meetings.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(previewResult.meetings.map(m => m.id)));
    }
  };

  const handleConfirmImport = async () => {
    if (!previewResult) return;
    const selectedItems = previewResult.meetings.filter(m => selectedIds.has(m.id));
    if (selectedItems.length === 0) return;

    setIsImporting(true);
    setFeedbackMsg(null);
    try {
      const result = await onExecuteImport(selectedItems);
      setFeedbackMsg({
        success: result.success,
        text: result.message
      });
      if (result.success) {
        setTimeout(() => {
          onClose();
        }, 1800);
      }
    } catch (err: any) {
      setFeedbackMsg({
        success: false,
        text: err?.message || 'Gagal mengimpor data meeting.'
      });
    } finally {
      setIsImporting(false);
    }
  };

  const selectedCount = selectedIds.size;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="w-full max-w-3xl rounded-3xl bg-slate-900 border border-purple-500/40 p-6 space-y-5 shadow-2xl my-6">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Import Microsoft Teams Meetings
              </h3>
              <p className="text-xs text-slate-400">
                Connected Account: <strong className="text-purple-300 font-mono">{teamsConfig.accountEmail}</strong>
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feedback Message */}
        {feedbackMsg && (
          <div className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 border ${
            feedbackMsg.success ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
          }`}>
            {feedbackMsg.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-400" />}
            <span>{feedbackMsg.text}</span>
          </div>
        )}

        {/* Filter Period Toolbar */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-purple-400" />
              <span className="font-semibold text-slate-300">Import Period:</span>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as TeamsImportPeriod)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-750 text-white font-medium text-xs focus:outline-none focus:border-purple-400"
              >
                <option value="TODAY">Today</option>
                <option value="THIS_WEEK">This Week</option>
                <option value="THIS_MONTH">This Month</option>
                <option value="NEXT_7_DAYS">Next 7 Days</option>
                <option value="NEXT_30_DAYS">Next 30 Days</option>
                <option value="CUSTOM">Custom Date Range</option>
              </select>
            </div>

            <button
              onClick={handleLoadPreview}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-850 hover:bg-slate-800 text-purple-300 text-xs font-semibold border border-purple-500/30 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Checking Graph...' : 'Refresh Preview'}</span>
            </button>
          </div>

          {/* Custom Date Inputs if CUSTOM selected */}
          {period === 'CUSTOM' && (
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-900 text-xs animate-fade-in">
              <div>
                <label className="block text-slate-400 text-[11px] mb-1">Start Date</label>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-750 text-white font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-400 text-[11px] mb-1">End Date</label>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-750 text-white font-mono text-xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="p-8 text-center text-slate-400 text-xs space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-purple-400" />
            <p>Menghubungkan ke Microsoft Graph API & membaca kalender real...</p>
          </div>
        )}

        {/* Preview Results Summary & Table */}
        {!isLoading && previewResult && (
          <div className="space-y-4">
            
            {/* Error or Empty State */}
            {!previewResult.success ? (
              <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/40 text-rose-300 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold text-rose-400">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Unable to access Microsoft Teams / Microsoft 365 Calendar</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {previewResult.message}
                </p>
                <p className="text-[11px] text-rose-400/90 font-mono">
                  No sample data will be shown. Sesuai kebijakan keamanan, data mock/dummy tidak diizinkan.
                </p>
              </div>
            ) : previewResult.meetings.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 text-center text-slate-400 text-xs space-y-1.5">
                <Video className="w-6 h-6 mx-auto text-slate-600" />
                <h4 className="font-bold text-slate-200">No Teams Meetings Found</h4>
                <p className="text-[11px] text-slate-500">
                  Tidak ditemukan meeting Microsoft Teams pada rentang waktu <strong>{previewResult.periodLabel}</strong>.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Stats Breakdown Card */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 text-[10px] uppercase block">Events Found</span>
                    <span className="text-sm font-bold text-white mt-0.5 block">{previewResult.totalEventsFound}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-purple-400 text-[10px] uppercase block">Teams Online</span>
                    <span className="text-sm font-bold text-purple-400 mt-0.5 block">{previewResult.teamsMeetingsFound}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-emerald-400 text-[10px] uppercase block">New to Import</span>
                    <span className="text-sm font-bold text-emerald-400 mt-0.5 block">{previewResult.newMeetingsCount}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-sky-400 text-[10px] uppercase block">Existing Updates</span>
                    <span className="text-sm font-bold text-sky-400 mt-0.5 block">{previewResult.alreadyImportedCount}</span>
                  </div>
                </div>

                {/* Meeting List with Checkboxes */}
                <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950">
                  <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs">
                    <button
                      onClick={toggleSelectAll}
                      className="text-[11px] text-purple-300 font-bold hover:text-purple-200"
                    >
                      {selectedIds.size === previewResult.meetings.length ? 'Deselect All' : 'Select All'}
                    </button>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Selected: <strong>{selectedCount}</strong> / {previewResult.meetings.length} meetings
                    </span>
                  </div>

                  <div className="divide-y divide-slate-850 max-h-64 overflow-y-auto">
                    {previewResult.meetings.map(item => {
                      const isSelected = selectedIds.has(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => toggleSelect(item.id)}
                          className={`p-3.5 flex items-start gap-3 cursor-pointer transition-colors text-xs ${
                            isSelected ? 'bg-purple-950/20 hover:bg-purple-950/30' : 'hover:bg-slate-900/60'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="mt-1 w-4 h-4 accent-purple-500 rounded"
                          />

                          <div className="flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="font-bold text-white text-xs">{item.subject}</h4>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                                item.syncAction === 'NEW' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                                item.syncAction === 'UPDATE' ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30' :
                                'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                              }`}>
                                {item.syncAction}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-slate-500" />
                                <span>{item.startTime.split('T')[0]}</span>
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-500" />
                                <span>{item.startTime.split('T')[1]?.slice(0, 5)} - {item.endTime.split('T')[1]?.slice(0, 5)}</span>
                              </span>
                              {item.organizerName && (
                                <span>Organizer: <strong className="text-slate-300">{item.organizerName}</strong></span>
                              )}
                            </div>

                            {item.joinUrl && (
                              <div className="text-[10px] text-purple-400 truncate max-w-md">
                                🔗 {item.joinUrl}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

        {/* Footer Actions */}
        <div className="flex justify-between items-center pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-750 font-semibold text-xs"
          >
            Cancel
          </button>

          {previewResult && previewResult.success && previewResult.meetings.length > 0 && (
            <button
              type="button"
              disabled={selectedCount === 0 || isImporting}
              onClick={handleConfirmImport}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold text-xs shadow-lg shadow-purple-600/30 flex items-center gap-1.5 transition-all"
            >
              <Video className={`w-3.5 h-3.5 ${isImporting ? 'animate-spin' : ''}`} />
              <span>{isImporting ? 'Importing...' : `Import ${selectedCount} Meetings to BeeAng`}</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
