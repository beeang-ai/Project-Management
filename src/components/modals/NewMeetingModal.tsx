import React, { useState } from 'react';
import { Calendar, X, Clock, MapPin, Plus, Trash2, Video, Globe, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface NewMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewMeetingModal: React.FC<NewMeetingModalProps> = ({ isOpen, onClose }) => {
  const { createMeeting, projects, users, currentUser, teamsConfig } = useApp();

  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState(projects[0]?.id || '');
  const [meetingType, setMeetingType] = useState<'INTERNAL' | 'TEAMS'>(
    teamsConfig.status === 'CONNECTED' && teamsConfig.defaultMeetingSource === 'MICROSOFT_TEAMS' ? 'TEAMS' : 'INTERNAL'
  );
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:30');
  const [location, setLocation] = useState(meetingType === 'TEAMS' ? 'Microsoft Teams Meeting (Online)' : 'Meeting Room Modena 8B');
  const [meetLink, setMeetLink] = useState('');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([currentUser.id]);
  const [agenda, setAgenda] = useState('');
  const [discussionNotes, setDiscussionNotes] = useState('');

  if (!isOpen) return null;

  const toggleParticipant = (uid: string) => {
    if (selectedParticipants.includes(uid)) {
      setSelectedParticipants(selectedParticipants.filter(id => id !== uid));
    } else {
      setSelectedParticipants([...selectedParticipants, uid]);
    }
  };

  const handleMeetingTypeChange = (type: 'INTERNAL' | 'TEAMS') => {
    setMeetingType(type);
    if (type === 'TEAMS') {
      setLocation('Microsoft Teams Online Meeting');
    } else {
      setLocation('Meeting Room Modena 8B');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    createMeeting({
      title: title.trim(),
      projectId,
      meetingType,
      source: meetingType === 'TEAMS' ? 'MICROSOFT_TEAMS' : 'INTERNAL',
      date,
      startTime,
      endTime,
      location,
      meetLink: meetLink.trim() || undefined,
      participantIds: selectedParticipants,
      agenda: agenda.trim(),
      discussionNotes: discussionNotes.trim(),
      decisions: [],
      actionItems: [],
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-2xl rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Schedule Project Meeting</h2>
              <p className="text-[11px] text-slate-400">Pilih tipe meeting, kelola peserta, notulen, dan sinkronisasi Microsoft Teams.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Meeting Type Selector (Internal vs Teams) */}
          <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
            <label className="block font-semibold text-slate-300">Meeting Type & Platform:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                meetingType === 'INTERNAL' ? 'bg-amber-500/10 border-amber-500/40 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}>
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="meetingType"
                    checked={meetingType === 'INTERNAL'}
                    onChange={() => handleMeetingTypeChange('INTERNAL')}
                    className="w-4 h-4 accent-amber-400"
                  />
                  <span className="font-bold">Internal Meeting</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">Offline / Room</span>
              </label>

              <label className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                meetingType === 'TEAMS' ? 'bg-purple-600/15 border-purple-500/40 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}>
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="meetingType"
                    checked={meetingType === 'TEAMS'}
                    onChange={() => handleMeetingTypeChange('TEAMS')}
                    className="w-4 h-4 accent-purple-400"
                  />
                  <div className="flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-purple-400" />
                    <span className="font-bold">Microsoft Teams Meeting</span>
                  </div>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                  teamsConfig.status === 'CONNECTED' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                }`}>
                  {teamsConfig.status === 'CONNECTED' ? '● Connected' : '○ Offline Mode'}
                </span>
              </label>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Meeting Title *</label>
            <input
              type="text"
              required
              placeholder="Contoh: ERP Weekly Alignment & Cutover Sync"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Project</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Start</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-300 mb-1">End</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Location / Room</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Custom Online Link (Optional)</label>
              <input
                type="url"
                placeholder={meetingType === 'TEAMS' ? 'Auto-generated Teams link upon save' : 'https://...'}
                value={meetLink}
                onChange={(e) => setMeetLink(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none font-mono text-[11px]"
              />
            </div>
          </div>

          {/* Attendees Selector */}
          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">Peserta (Attendees):</label>
            <div className="flex flex-wrap gap-2">
              {users.map(u => {
                const isSelected = selectedParticipants.includes(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => toggleParticipant(u.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      isSelected
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <img src={u.avatar} alt={u.name} className="w-4 h-4 rounded-full object-cover" />
                    <span>{u.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Agenda Utama</label>
            <textarea
              rows={2}
              placeholder="Poin-poin pembahasan utama..."
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              className="w-full p-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 resize-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Catatan Diskusi / Notulen Awal</label>
            <textarea
              rows={2}
              placeholder="Catatan hasil diskusi awal..."
              value={discussionNotes}
              onChange={(e) => setDiscussionNotes(e.target.value)}
              className="w-full p-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-md shadow-amber-500/20"
            >
              {meetingType === 'TEAMS' ? 'Schedule & Create Teams Meeting' : 'Schedule Meeting'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
