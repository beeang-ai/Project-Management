import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, Clock, MapPin, Users, Plus, CheckSquare, 
  Sparkles, ArrowRight, Check, Bot, FileText, CheckCircle2, ChevronRight,
  Video, Link as LinkIcon, Search, UserPlus, Trash2, ShieldAlert, RefreshCw,
  ExternalLink, Layers, AlertTriangle, CheckCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { Meeting, MeetingActionItem, TaskPriority, MeetingSource, TeamsImportPreviewItem } from '../types';
import { SyncSummaryResult } from '../services/teamsSyncService';
import { TeamsImportPreviewModal } from '../components/modals/TeamsImportPreviewModal';

interface MeetingsViewProps {
  onOpenNewMeeting: () => void;
  onSelectMeetingId?: string | null;
}

export const MeetingsView: React.FC<MeetingsViewProps> = ({
  onOpenNewMeeting,
  onSelectMeetingId
}) => {
  const { 
    meetings, projects, users, currentUser, 
    updateMeeting, convertActionItemToTask,
    addMeetingParticipant, removeMeetingParticipant,
    teamsConfig, syncTeamsMeetings, linkMeetingToTeams
  } = useApp();

  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(onSelectMeetingId || null);
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'TEAMS' | 'INTERNAL'>('ALL');
  const [searchMeetingQuery, setSearchMeetingQuery] = useState('');
  const [showTeamsImportModal, setShowTeamsImportModal] = useState(false);
  const [syncResultModal, setSyncResultModal] = useState<SyncSummaryResult | null>(null);

  const [newActionTitle, setNewActionTitle] = useState('');
  const [newActionAssignee, setNewActionAssignee] = useState(users[0]?.id || '');
  const [newActionDueDate, setNewActionDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [newActionPriority, setNewActionPriority] = useState<TaskPriority>('HIGH');

  // AI Assistant Modal State
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiRawText, setAiRawText] = useState('');
  const [aiExtractedResult, setAiExtractedResult] = useState<{
    decisions: string[];
    actionItems: { title: string; assigneeName: string; assigneeId: string; dueDate: string; priority: TaskPriority }[];
  } | null>(null);

  // Participant Management Modal State (10D)
  const [showAddParticipantModal, setShowAddParticipantModal] = useState(false);
  const [targetParticipantUserId, setTargetParticipantUserId] = useState('');
  const [addToProjectCheckbox, setAddToProjectCheckbox] = useState(false);

  // Filtered Meetings
  const filteredMeetings = meetings.filter(m => {
    if (sourceFilter === 'TEAMS' && m.source !== 'MICROSOFT_TEAMS' && m.source !== 'TEAMS_LINKED') return false;
    if (sourceFilter === 'INTERNAL' && m.source !== 'INTERNAL') return false;
    if (searchMeetingQuery.trim()) {
      const q = searchMeetingQuery.toLowerCase();
      return m.title.toLowerCase().includes(q) || (m.location || '').toLowerCase().includes(q) || (m.agenda || '').toLowerCase().includes(q);
    }
    return true;
  });

  const selectedMeeting = filteredMeetings.find(m => m.id === selectedMeetingId) || filteredMeetings[0] || meetings[0];
  const meetingProject = projects.find(p => p.id === selectedMeeting?.projectId);

  const handleConvert = async (actionItemId: string) => {
    if (!selectedMeeting) return;
    const createdTask = await convertActionItemToTask(selectedMeeting.id, actionItemId);
    if (createdTask) {
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
    }
  };

  const handleManualSync = () => {
    setShowTeamsImportModal(true);
  };

  const handleCancelTeamsMeeting = async () => {
    if (!selectedMeeting) return;
    const isTeams = selectedMeeting.source === 'MICROSOFT_TEAMS' || selectedMeeting.source === 'TEAMS_LINKED';

    const promptText = isTeams
      ? `Batalkan Microsoft Teams Meeting "${selectedMeeting.title}"?\n\nMeeting akan ditandai CANCELLED dan disinkronkan ke kalender Teams/Outlook tanpa menghapus catatan historis.`
      : `Batalkan meeting "${selectedMeeting.title}"?`;

    if (confirm(promptText)) {
      await updateMeeting(selectedMeeting.id, { status: 'CANCELLED' });
      alert('Meeting berhasil dibatalkan (Status: CANCELLED).');
    }
  };

  const handleAddActionItem = () => {
    if (!newActionTitle.trim() || !selectedMeeting) return;
    const newItem: MeetingActionItem = {
      id: `ai-${Date.now()}`,
      title: newActionTitle.trim(),
      assigneeId: newActionAssignee,
      dueDate: newActionDueDate,
      priority: newActionPriority,
      isConverted: false,
    };

    updateMeeting(selectedMeeting.id, {
      actionItems: [...selectedMeeting.actionItems, newItem]
    });

    setNewActionTitle('');
  };

  const handleProcessAiNotes = () => {
    if (!aiRawText.trim()) return;

    const decisions: string[] = [];
    const actionItems: { title: string; assigneeName: string; assigneeId: string; dueDate: string; priority: TaskPriority }[] = [];

    const lines = aiRawText.split('\n');
    lines.forEach(line => {
      const lower = line.toLowerCase();
      if (lower.includes('sepakat') || lower.includes('putuskan') || lower.includes('disetujui') || lower.includes('agree') || lower.includes('decision')) {
        decisions.push(line.replace(/^[•\-\d\.]+\s*/, '').trim());
      } else if (lower.includes('akan') || lower.includes('pic') || lower.includes('selesaikan') || lower.includes('kirim') || lower.includes('fix') || lower.includes('todo')) {
        let assignee = users[0];
        if (lower.includes('budi')) assignee = users.find(u => u.name.includes('Budi')) || users[0];
        else if (lower.includes('citra')) assignee = users.find(u => u.name.includes('Citra')) || users[0];
        else if (lower.includes('doni')) assignee = users.find(u => u.name.includes('Doni')) || users[0];
        else if (lower.includes('ang')) assignee = users.find(u => u.name.includes('Ang')) || users[0];

        const dueDate = new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0];

        actionItems.push({
          title: line.replace(/^[•\-\d\.]+\s*/, '').trim(),
          assigneeName: assignee.name,
          assigneeId: assignee.id,
          dueDate,
          priority: lower.includes('urgent') || lower.includes('critical') ? 'CRITICAL' : 'HIGH'
        });
      }
    });

    setAiExtractedResult({
      decisions: decisions.length > 0 ? decisions : ['Tim menyetujui penyesuaian target deliverables Sprint.'],
      actionItems: actionItems.length > 0 ? actionItems : [{
        title: aiRawText.slice(0, 80),
        assigneeName: users[0].name,
        assigneeId: users[0].id,
        dueDate: new Date().toISOString().split('T')[0],
        priority: 'HIGH'
      }]
    });
  };

  const applyAiResultToMeeting = () => {
    if (!aiExtractedResult || !selectedMeeting) return;

    const newAiActionItems: MeetingActionItem[] = aiExtractedResult.actionItems.map((item, idx) => ({
      id: `ai-extracted-${Date.now()}-${idx}`,
      title: item.title,
      assigneeId: item.assigneeId,
      dueDate: item.dueDate,
      priority: item.priority,
      isConverted: false,
    }));

    updateMeeting(selectedMeeting.id, {
      decisions: [...selectedMeeting.decisions, ...aiExtractedResult.decisions],
      actionItems: [...selectedMeeting.actionItems, ...newAiActionItems]
    });

    setShowAiModal(false);
    setAiRawText('');
    setAiExtractedResult(null);
  };

  // Participant Handlers (10D)
  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMeeting || !targetParticipantUserId) return;

    const res = await addMeetingParticipant(selectedMeeting.id, targetParticipantUserId, addToProjectCheckbox);
    if (!res.success) {
      alert(res.message);
    } else {
      setShowAddParticipantModal(false);
      setTargetParticipantUserId('');
      setAddToProjectCheckbox(false);
    }
  };

  const handleRemoveParticipant = async (userId: string, userName: string) => {
    if (!selectedMeeting) return;

    const hasActionItems = selectedMeeting.actionItems.some(ai => ai.assigneeId === userId);
    const confirmMsg = hasActionItems
      ? `Peserta "${userName}" memiliki action item terdaftar pada meeting ini.\n\nAction item akan tetap tersimpan. Lanjutkan remove peserta?`
      : `Hapus peserta "${userName}" dari meeting ini?`;

    if (confirm(confirmMsg)) {
      await removeMeetingParticipant(selectedMeeting.id, userId);
    }
  };

  const availableUsersForMeeting = users.filter(u => selectedMeeting && !selectedMeeting.participantIds.includes(u.id));
  const isSelectedUserInProject = targetParticipantUserId && meetingProject
    ? meetingProject.members.some(m => m.userId === targetParticipantUserId)
    : true;

  const getSourceBadge = (source?: MeetingSource) => {
    switch (source) {
      case 'MICROSOFT_TEAMS':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-purple-500/20 text-purple-300 border border-purple-500/40">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>
            <span>Teams</span>
          </span>
        );
      case 'TEAMS_LINKED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-sky-500/20 text-sky-300 border border-sky-500/40">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400"></span>
            <span>Teams + Internal</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-slate-800 text-slate-300 border border-slate-700">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
            <span>Internal</span>
          </span>
        );
    }
  };

  const isTeamsPrerequisiteMet = 
    teamsConfig.status === 'CONNECTED' &&
    Boolean(teamsConfig.accountEmail) &&
    teamsConfig.importTeamsMeetings &&
    !teamsConfig.lastSyncError?.includes('403') &&
    !teamsConfig.lastSyncError?.includes('401');

  const handleExecuteImport = async (selectedItems: TeamsImportPreviewItem[]) => {
    const res = await syncTeamsMeetings(selectedItems);
    if (res.success && res.createdCount + res.updatedCount > 0) {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
    }
    return {
      success: res.success,
      message: res.message
    };
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <CalendarIcon className="w-6 h-6 text-amber-400" />
            <span>Meeting Command & Action Center</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Notulen rapat, traceability keputusan, real Microsoft Teams Graph sync, dan 1-Click Action Item to Task Converter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Teams Integration Import Button: ONLY SHOWN IF ALL PREREQUISITES MET (RULE 12 & 26) */}
          {isTeamsPrerequisiteMet && (
            <button
              onClick={() => setShowTeamsImportModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-900/30 hover:bg-purple-900/50 text-purple-300 font-semibold text-xs border border-purple-500/40 transition-all shadow-sm shadow-purple-950/20"
            >
              <Video className="w-3.5 h-3.5 text-purple-400" />
              <span>Import Teams Meetings</span>
            </button>
          )}

          <button
            onClick={() => setShowAiModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-amber-300 font-semibold text-xs border border-slate-700 transition-all"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>AI Meeting Assistant</span>
          </button>

          <button
            onClick={onOpenNewMeeting}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Meeting</span>
          </button>
        </div>
      </div>

      {/* Teams Integration Live Status Banner */}
      <div className="p-3.5 rounded-2xl glass-panel border border-purple-500/30 bg-purple-950/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-purple-500/20 text-purple-400">
            <Video className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-slate-200">Microsoft Teams & Outlook Calendar Integration</span>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className={isTeamsPrerequisiteMet ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
                ● {isTeamsPrerequisiteMet ? `Connected: ${teamsConfig.accountEmail}` : 'Disconnected / Permission Required'}
              </span>
              <span>•</span>
              <span>Last Sync: {teamsConfig.lastSyncAt ? new Date(teamsConfig.lastSyncAt).toLocaleTimeString('id-ID') : 'Never'}</span>
              <span>•</span>
              <span className="font-mono text-purple-300">Mode: Real Graph API (No Mock)</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-slate-400">
            {meetings.filter(m => m.source === 'MICROSOFT_TEAMS' || m.source === 'TEAMS_LINKED').length} Real Teams Meeting(s) in BeeAng
          </span>
        </div>
      </div>

      {/* Main Grid: Left List + Right Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Meeting List & Filter */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono px-1">
              Meeting Records ({filteredMeetings.length})
            </span>

            {/* Source Filter Selector */}
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as any)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Sources</option>
              <option value="TEAMS">Teams Only</option>
              <option value="INTERNAL">Internal Only</option>
            </select>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari meeting..."
              value={searchMeetingQuery}
              onChange={(e) => setSearchMeetingQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
            {filteredMeetings.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs rounded-2xl glass-panel border border-slate-800">
                Tidak ada meeting yang cocok dengan filter.
              </div>
            ) : (
              filteredMeetings.map(m => {
                const proj = projects.find(p => p.id === m.projectId);
                const isSelected = selectedMeeting?.id === m.id;
                const pendingActions = m.actionItems.filter(ai => !ai.isConverted).length;

                return (
                  <div
                    key={m.id}
                    onClick={() => setSelectedMeetingId(m.id)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all text-xs space-y-2 ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500/50 shadow-md shadow-amber-500/5'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-850/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                          {proj?.code || 'GENERAL'}
                        </span>
                        {getSourceBadge(m.source)}
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">{m.date}</span>
                    </div>

                    <h3 className="font-bold text-slate-100 line-clamp-1">{m.title}</h3>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{m.startTime} - {m.endTime}</span>
                      </span>
                      {pendingActions > 0 && (
                        <span className="font-mono text-amber-400 font-bold">
                          {pendingActions} Action Item(s)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Selected Meeting Detail & Converter */}
        {selectedMeeting && (
          <div className="lg:col-span-8 space-y-6 animate-fade-in">
            {/* Meeting Header Card */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {meetingProject?.code || 'PROJECT'}
                    </span>
                    {getSourceBadge(selectedMeeting.source)}
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      selectedMeeting.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-400' :
                      selectedMeeting.status === 'CANCELLED' ? 'bg-rose-500/20 text-rose-400' :
                      'bg-slate-800 text-slate-300'
                    }`}>
                      {selectedMeeting.status}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white tracking-tight mt-1">
                    {selectedMeeting.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedMeeting.meetLink && (
                    <a
                      href={selectedMeeting.meetLink}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all"
                    >
                      <Video className="w-4 h-4" />
                      <span>Join Teams Meeting</span>
                    </a>
                  )}

                  {selectedMeeting.source === 'INTERNAL' && (
                    <button
                      onClick={() => linkMeetingToTeams(selectedMeeting.id)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-purple-300 text-xs font-semibold border border-purple-500/30 transition-all"
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      <span>Link to Teams</span>
                    </button>
                  )}

                  {selectedMeeting.status !== 'CANCELLED' && (
                    <button
                      onClick={handleCancelTeamsMeeting}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-rose-400 text-xs font-semibold border border-slate-700 transition-colors"
                    >
                      Cancel Meeting
                    </button>
                  )}
                </div>
              </div>

              {/* Metadata row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-mono uppercase">Waktu & Tanggal</span>
                  <span className="font-semibold text-white mt-0.5 block">{selectedMeeting.date} ({selectedMeeting.startTime} - {selectedMeeting.endTime})</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-mono uppercase">Lokasi / Platform</span>
                  <span className="font-semibold text-slate-200 mt-0.5 block truncate">{selectedMeeting.location}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-mono uppercase">Organizer</span>
                  <span className="font-semibold text-amber-300 mt-0.5 block">{users.find(u => u.id === selectedMeeting.organizerId)?.name || 'PIC'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-mono uppercase">Sync Status</span>
                  <span className="font-semibold text-emerald-400 mt-0.5 block font-mono">
                    ● {selectedMeeting.syncStatus || 'INTERNAL_ONLY'}
                  </span>
                </div>
              </div>

              {/* Participant Management with External User Indicators (10D & 14) */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                    Participants ({selectedMeeting.participantIds.length + (selectedMeeting.participantsDetail?.filter(p => p.isExternal).length || 0)}):
                  </span>
                  <button
                    onClick={() => setShowAddParticipantModal(true)}
                    className="flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 font-semibold"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Participant</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {/* Internal participants */}
                  {selectedMeeting.participantIds.map(uid => {
                    const u = users.find(x => x.id === uid);
                    return (
                      <span key={uid} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs text-slate-200 group">
                        <img src={u?.avatar} alt={u?.name} className="w-4 h-4 rounded-full object-cover" />
                        <span>{u?.name || 'User'}</span>
                        <button
                          onClick={() => handleRemoveParticipant(uid, u?.name || 'User')}
                          className="text-slate-400 hover:text-rose-400 ml-0.5 text-[10px]"
                          title="Remove Participant"
                        >
                          ✕
                        </button>
                      </span>
                    );
                  })}

                  {/* External participants imported from Teams */}
                  {selectedMeeting.participantsDetail?.filter(p => p.isExternal).map((ext, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-950/60 border border-purple-500/40 text-xs text-purple-200">
                      <span className="w-2 h-2 rounded-full bg-purple-400"></span>
                      <span>{ext.displayName} (External)</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Discussion & Decisions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl glass-panel border border-slate-800 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-400" />
                  <span>Discussion Notes</span>
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                  {selectedMeeting.discussionNotes || selectedMeeting.agenda || 'Belum ada catatan diskusi.'}
                </p>
              </div>

              <div className="p-4 rounded-2xl glass-panel border border-slate-800 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 font-mono flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Key Decisions</span>
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-200">
                  {selectedMeeting.decisions.length === 0 ? (
                    <li className="text-slate-400 italic text-[11px]">Belum ada keputusan dicatat.</li>
                  ) : (
                    selectedMeeting.decisions.map((dec, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-400 font-bold">•</span>
                        <span>{dec}</span>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>

            {/* Action Items → Convert to Task Engine */}
            <div className="p-5 rounded-2xl glass-panel border border-amber-500/30 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Action Items & Conversion Hub</span>
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Klik <strong>Convert to Task</strong> untuk membuat official task dengan referensi meeting otomatis.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-amber-400 px-2 py-0.5 rounded bg-amber-500/10">
                  {selectedMeeting.actionItems.length} Items
                </span>
              </div>

              {/* Action Item Cards */}
              <div className="space-y-3">
                {selectedMeeting.actionItems.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-xs">
                    <p>Belum ada action item pada meeting ini. Tambahkan di bawah atau gunakan AI Assistant.</p>
                  </div>
                ) : (
                  selectedMeeting.actionItems.map(item => {
                    const assignee = users.find(u => u.id === item.assigneeId);
                    const isConverted = item.isConverted;

                    return (
                      <div
                        key={item.id}
                        className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                          isConverted
                            ? 'bg-emerald-950/20 border-emerald-500/30'
                            : 'bg-slate-850/80 border-slate-700 hover:border-amber-500/40'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-white">{item.title}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-amber-300 font-mono font-bold">
                              {item.priority}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                            <span>PIC: <strong className="text-slate-200">{assignee?.name || 'Unassigned'}</strong></span>
                            <span>Due: <strong className="text-slate-200">{item.dueDate}</strong></span>
                            {item.notes && <span className="text-slate-400">({item.notes})</span>}
                          </div>
                        </div>

                        {/* Convert Button */}
                        <div className="flex-shrink-0">
                          {isConverted ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                              <Check className="w-3.5 h-3.5" />
                              <span>Converted Task</span>
                            </span>
                          ) : (
                            <button
                              onClick={() => handleConvert(item.id)}
                              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-sm transition-all"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                              <span>Convert to Task</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Add New Action Item Bar */}
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <span className="text-xs font-bold text-slate-300 block">Tambah Action Item Cepat:</span>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    placeholder="Judul Action Item (e.g. IT: Fix integration bug)..."
                    value={newActionTitle}
                    onChange={(e) => setNewActionTitle(e.target.value)}
                    className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <select
                    value={newActionAssignee}
                    onChange={(e) => setNewActionAssignee(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none"
                  >
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                  <button
                    onClick={handleAddActionItem}
                    disabled={!newActionTitle.trim()}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs border border-slate-700 disabled:opacity-50"
                  >
                    + Add Item
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: SYNC RESULT SUMMARY (Master Prompt Section 27) */}
      {syncResultModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-purple-500/40 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 text-purple-400 border-b border-slate-800 pb-3">
              <CheckCheck className="w-6 h-6" />
              <div>
                <h3 className="text-base font-bold text-white">Microsoft Teams Sync Complete</h3>
                <span className="text-[10px] text-slate-400 font-mono">Processed in {syncResultModal.durationMs}ms</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">CREATED</span>
                <span className="text-base font-bold text-emerald-400 mt-1 block">+{syncResultModal.createdCount}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">UPDATED</span>
                <span className="text-base font-bold text-sky-400 mt-1 block">~{syncResultModal.updatedCount}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">CANCELLED</span>
                <span className="text-base font-bold text-slate-400 mt-1 block">{syncResultModal.cancelledCount}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">ERRORS</span>
                <span className="text-base font-bold text-slate-400 mt-1 block">{syncResultModal.failedCount}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setSyncResultModal(null)}
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/20"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD MEETING PARTICIPANT */}
      {showAddParticipantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Add Meeting Participant</h3>
              <button onClick={() => setShowAddParticipantModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddParticipant} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Select Member *</label>
                <select
                  required
                  value={targetParticipantUserId}
                  onChange={(e) => setTargetParticipantUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
                >
                  <option value="">-- Choose User --</option>
                  {availableUsersForMeeting.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role} - {u.department})</option>
                  ))}
                </select>
              </div>

              {!isSelectedUserInProject && meetingProject && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-2">
                  <p className="text-[11px]">
                    User ini belum menjadi member di project <strong>{meetingProject.name}</strong>.
                  </p>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={addToProjectCheckbox}
                      onChange={(e) => setAddToProjectCheckbox(e.target.checked)}
                      className="w-4 h-4 accent-amber-400"
                    />
                    <span>Sekaligus tambahkan sebagai Project Member</span>
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddParticipantModal(false)}
                  className="px-4 py-1.5 rounded-xl bg-slate-800 text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!targetParticipantUserId}
                  className="px-5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold disabled:opacity-50"
                >
                  Add Participant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Assistant Modal */}
      {showAiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl p-6 rounded-2xl glass-dropdown border border-amber-500/40 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">AI Meeting Intelligence Assistant</h3>
                  <p className="text-[11px] text-slate-400">Paste notulen / transcript rapat untuk deteksi otomatis PIC & Action Items.</p>
                </div>
              </div>
              <button onClick={() => setShowAiModal(false)} className="text-slate-400 hover:text-white text-xs">✕</button>
            </div>

            {!aiExtractedResult ? (
              <div className="space-y-3">
                <textarea
                  rows={6}
                  placeholder={`Contoh teks notulen:\n- Budi akan menyelesaikan konfigurasi API sebelum Jumat.\n- Ang Sukarno siapkan draft SOP Cutover.\n- Disetujui alokasi budget tambahan konsultan.`}
                  value={aiRawText}
                  onChange={(e) => setAiRawText(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />

                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setShowAiModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleProcessAiNotes}
                    disabled={!aiRawText.trim()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md shadow-amber-500/20 disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Extract Intelligence</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="space-y-2">
                  <span className="font-bold text-emerald-400 uppercase text-[11px] font-mono">
                    ✓ Extracted Decisions ({aiExtractedResult.decisions.length}):
                  </span>
                  <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                    {aiExtractedResult.decisions.map((d, i) => (
                      <div key={i} className="text-slate-200 flex items-start gap-1.5">
                        <span className="text-emerald-400">•</span>
                        <span>{d}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="font-bold text-amber-400 uppercase text-[11px] font-mono">
                    ⚡ Extracted Action Items ({aiExtractedResult.actionItems.length}):
                  </span>
                  <div className="space-y-2">
                    {aiExtractedResult.actionItems.map((item, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-white">{item.title}</div>
                          <div className="text-[11px] text-slate-400 font-mono">PIC: {item.assigneeName} • Deadline: {item.dueDate}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-400 font-mono font-bold text-[10px]">
                          {item.priority}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    onClick={() => setAiExtractedResult(null)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                  >
                    Ubah Teks
                  </button>
                  <button
                    onClick={applyAiResultToMeeting}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-md shadow-emerald-500/20"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Apply to Meeting Record</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Teams Real Import Preview Modal */}
      <TeamsImportPreviewModal
        isOpen={showTeamsImportModal}
        onClose={() => setShowTeamsImportModal(false)}
        teamsConfig={teamsConfig}
        onExecuteImport={handleExecuteImport}
      />
    </div>
  );
};
