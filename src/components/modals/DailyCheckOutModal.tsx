import React, { useState } from 'react';
import { 
  Clock, CheckCircle2, AlertOctagon, Check, X, 
  HelpCircle, MessageSquare
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';
import { IncompleteReasonItem } from '../../types';

interface DailyCheckOutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DailyCheckOutModal: React.FC<DailyCheckOutModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, tasks, submitCheckOut, todayCheckOut } = useApp();

  const myTasks = tasks.filter(t => t.assigneeId === currentUser.id);
  const completedTasks = myTasks.filter(t => t.status === 'DONE');
  const incompleteTasks = myTasks.filter(t => t.status !== 'DONE' && t.status !== 'CANCELLED');
  const overdueTasks = incompleteTasks.filter(t => t.dueDate < '2026-08-26');

  // Reason records state
  const [reasons, setReasons] = useState<Record<string, { reason: IncompleteReasonItem['reason']; notes: string }>>(() => {
    const init: Record<string, { reason: IncompleteReasonItem['reason']; notes: string }> = {};
    incompleteTasks.forEach(t => {
      init[t.id] = {
        reason: t.status === 'BLOCKED' ? 'Blocked' : (t.status === 'WAITING' ? 'Waiting' : 'Not Started'),
        notes: t.blockedReason || t.waitingFor || ''
      };
    });
    return init;
  });

  const [reflectionNotes, setReflectionNotes] = useState<string>(todayCheckOut?.reflectionNotes || '');

  if (!isOpen) return null;

  const handleReasonChange = (taskId: string, reason: IncompleteReasonItem['reason']) => {
    setReasons(prev => ({
      ...prev,
      [taskId]: {
        ...prev[taskId],
        reason
      }
    }));
  };

  const handleNotesChange = (taskId: string, notes: string) => {
    setReasons(prev => ({
      ...prev,
      [taskId]: {
        ...prev[taskId],
        notes
      }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const formattedReasons: IncompleteReasonItem[] = incompleteTasks.map(t => ({
      taskId: t.id,
      taskTitle: t.title,
      reason: reasons[t.id]?.reason || 'Other',
      notes: reasons[t.id]?.notes || '',
    }));

    submitCheckOut(formattedReasons, reflectionNotes);
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.6 }
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-2xl rounded-3xl glass-dropdown border border-slate-700 p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-mono font-bold uppercase tracking-widest text-sky-400">
                DAILY EVENING CHECK-OUT (17:00)
              </span>
              <h2 className="text-xl font-extrabold text-white">
                Daily Work Accountability Review
              </h2>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Work Summary Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-center">
            <span className="text-xs font-bold text-emerald-400 block">✅ Completed</span>
            <span className="text-xl font-mono font-bold text-white mt-0.5 block">{completedTasks.length} Tasks</span>
          </div>
          <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/25 text-center">
            <span className="text-xs font-bold text-sky-400 block">🔵 In Progress</span>
            <span className="text-xl font-mono font-bold text-white mt-0.5 block">{incompleteTasks.length} Tasks</span>
          </div>
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-center">
            <span className="text-xs font-bold text-rose-400 block">🔴 Overdue</span>
            <span className="text-xl font-mono font-bold text-white mt-0.5 block">{overdueTasks.length} Tasks</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Uncompleted Tasks Reasons (Feature #6) */}
          {incompleteTasks.length > 0 && (
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-amber-400">
                Tasks Not Completed Today - Penyebab & Alasan:
              </label>
              <p className="text-[11px] text-slate-400 -mt-2">
                Manager dapat membedakan antara task terhambat approval (Waiting/Blocked) vs issue kapasitas.
              </p>

              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {incompleteTasks.map(task => {
                  const currentReason = reasons[task.id]?.reason || 'Not Started';
                  const currentNote = reasons[task.id]?.notes || '';

                  return (
                    <div key={task.id} className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">[{task.taskCode}] {task.title}</span>
                        <span className="text-[10px] font-mono text-amber-400">{task.progress}%</span>
                      </div>

                      {/* Radio reason options */}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                        {(['Waiting', 'Blocked', 'Not Started', 'Scope Creep', 'Other'] as const).map(opt => (
                          <label key={opt} className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name={`reason-${task.id}`}
                              value={opt}
                              checked={currentReason === opt}
                              onChange={() => handleReasonChange(task.id, opt)}
                              className="accent-amber-400"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>

                      <input
                        type="text"
                        placeholder="Detail penjelasan penyebab (e.g. Menunggu confirmation dari Finance)..."
                        value={currentNote}
                        onChange={(e) => handleNotesChange(task.id, e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reflection notes */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Catatan Refleksi & Evaluasi Hari Ini:</label>
            <textarea
              rows={2}
              placeholder="Catatan umum mengenai pencapaian atau kendala hari ini..."
              value={reflectionNotes}
              onChange={(e) => setReflectionNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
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
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/25 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Submit Daily Check-Out</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
