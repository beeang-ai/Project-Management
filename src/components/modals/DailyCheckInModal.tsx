import React, { useState } from 'react';
import { 
  Sparkles, CheckCircle2, Clock, AlertOctagon, Check, 
  Calendar, ArrowRight, X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';

interface DailyCheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DailyCheckInModal: React.FC<DailyCheckInModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, tasks, submitCheckIn, todayCheckIn } = useApp();

  const myTasks = tasks.filter(t => t.assigneeId === currentUser.id && t.status !== 'DONE' && t.status !== 'CANCELLED');
  const overdueCount = myTasks.filter(t => t.dueDate < '2026-08-26').length;
  const dueTodayCount = myTasks.filter(t => t.dueDate === '2026-08-26').length;
  const upcomingCount = myTasks.filter(t => t.dueDate > '2026-08-26').length;

  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>(
    todayCheckIn?.selectedTaskIds || myTasks.slice(0, 3).map(t => t.id)
  );
  const [plannedHours, setPlannedHours] = useState<number>(todayCheckIn?.plannedHours || 7.5);
  const [focusNote, setFocusNote] = useState<string>(todayCheckIn?.focusNote || '');

  if (!isOpen) return null;

  const toggleTaskSelection = (taskId: string) => {
    if (selectedTaskIds.includes(taskId)) {
      setSelectedTaskIds(selectedTaskIds.filter(id => id !== taskId));
    } else {
      setSelectedTaskIds([...selectedTaskIds, taskId]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCheckIn(selectedTaskIds, plannedHours, focusNote);
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 }
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-xl rounded-3xl glass-dropdown border border-amber-500/40 p-6 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-mono font-bold uppercase tracking-widest text-amber-400">
                DAILY MORNING CHECK-IN (08:00)
              </span>
              <h2 className="text-xl font-extrabold text-white">
                Good Morning, {currentUser.name.split(' ')[0]} 👋
              </h2>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Morning Status Briefing Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-center">
            <span className="text-xs font-bold text-rose-400 block">🔴 Overdue</span>
            <span className="text-xl font-mono font-bold text-white mt-0.5 block">{overdueCount} Tasks</span>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-center">
            <span className="text-xs font-bold text-amber-400 block">🟠 Due Today</span>
            <span className="text-xl font-mono font-bold text-white mt-0.5 block">{dueTodayCount} Tasks</span>
          </div>
          <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/25 text-center">
            <span className="text-xs font-bold text-sky-400 block">🟡 Upcoming</span>
            <span className="text-xl font-mono font-bold text-white mt-0.5 block">{upcomingCount} Tasks</span>
          </div>
        </div>

        {/* Task Selection */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
              Apa yang akan Anda kerjakan hari ini? (Pilih Prioritas):
            </label>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {myTasks.length === 0 ? (
                <p className="text-xs text-slate-400 italic">Tidak ada task aktif dalam antrian.</p>
              ) : (
                myTasks.map(task => {
                  const isChecked = selectedTaskIds.includes(task.id);
                  return (
                    <div
                      key={task.id}
                      onClick={() => toggleTaskSelection(task.id)}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                        isChecked
                          ? 'bg-amber-500/15 border-amber-500/50 text-white'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 ${
                          isChecked ? 'bg-amber-500 border-amber-400 text-slate-950' : 'border-slate-700 bg-slate-950'
                        }`}>
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono font-bold text-amber-400">{task.taskCode}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">{task.priority}</span>
                          </div>
                          <p className="text-xs font-semibold truncate mt-0.5">{task.title}</p>
                        </div>
                      </div>

                      <span className="text-[11px] font-mono text-slate-400 flex-shrink-0">{task.dueDate}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Planned Hours & Focus Note */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Target Jam Kerja:</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="14"
                  value={plannedHours}
                  onChange={(e) => setPlannedHours(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
                />
                <span className="text-xs text-slate-400">Jam</span>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Catatan Fokus Hari Ini:</label>
              <input
                type="text"
                placeholder="Misal: Tuntaskan finalisasi budget dan selesaikan review middleware..."
                value={focusNote}
                onChange={(e) => setFocusNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={selectedTaskIds.length === 0}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/25 flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>Submit Daily Check-In</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
