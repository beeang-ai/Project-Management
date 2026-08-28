import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, 
  CheckCircle2, AlertOctagon, Layers, ArrowRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Task, Meeting } from '../types';

interface CalendarViewProps {
  onOpenTaskDetail: (task: Task) => void;
  onOpenMeetingDetail: (meetingId: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  onOpenTaskDetail,
  onOpenMeetingDetail
}) => {
  const { tasks, meetings, projects } = useApp();
  const [selectedDate, setSelectedDate] = useState<string>('2026-08-26');

  // Days in August 2026
  const daysInMonth = Array.from({ length: 31 }, (_, i) => {
    const dayNum = i + 1;
    const dateStr = `2026-08-${dayNum.toString().padStart(2, '0')}`;
    return {
      dayNum,
      dateStr,
      dayName: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(2026, 7, dayNum).getDay()]
    };
  });

  const getEventsForDate = (dateStr: string) => {
    const dateTasks = tasks.filter(t => t.dueDate === dateStr);
    const dateMeetings = meetings.filter(m => m.date === dateStr);
    const dateMilestones = projects.flatMap(p => 
      (p.milestones || []).filter(m => m.targetDate === dateStr).map(m => ({ ...m, projectCode: p.code }))
    );
    return { dateTasks, dateMeetings, dateMilestones };
  };

  const selectedEvents = getEventsForDate(selectedDate);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <CalendarIcon className="w-6 h-6 text-amber-400" />
            <span>Unified Command Calendar</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Visualisasi terintegrasi untuk Task Deadlines, Meeting Sync, dan Project Milestones dalam satu kalender.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-850 border border-slate-700 text-xs font-mono font-bold text-slate-200">
            <span>AUGUST 2026</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Monthly Matrix, Right Selected Day Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Calendar Matrix */}
        <div className="lg:col-span-2 rounded-2xl glass-panel border border-slate-800 p-5 space-y-4">
          {/* Day of Week Headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold font-mono text-slate-400 uppercase pb-2 border-b border-slate-800">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Month Days Grid (August 2026 starts on Saturday = 6 offset days) */}
          <div className="grid grid-cols-7 gap-1.5">
            {/* 6 offset empty spaces for Saturday start */}
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[85px] p-1.5 rounded-xl bg-slate-900/20 border border-transparent opacity-30"></div>
            ))}

            {daysInMonth.map(d => {
              const { dateTasks, dateMeetings, dateMilestones } = getEventsForDate(d.dateStr);
              const isSelected = selectedDate === d.dateStr;
              const isToday = d.dateStr === '2026-08-26';
              const hasEvents = dateTasks.length > 0 || dateMeetings.length > 0 || dateMilestones.length > 0;

              return (
                <div
                  key={d.dateStr}
                  onClick={() => setSelectedDate(d.dateStr)}
                  className={`min-h-[85px] p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-400 shadow-md'
                      : isToday
                      ? 'bg-slate-800/80 border-amber-500/40'
                      : hasEvents
                      ? 'bg-slate-850/60 border-slate-750 hover:border-slate-600'
                      : 'bg-slate-900/40 border-slate-800/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-mono font-bold ${
                      isToday ? 'px-1.5 py-0.2 rounded bg-amber-500 text-slate-950' : isSelected ? 'text-amber-300' : 'text-slate-300'
                    }`}>
                      {d.dayNum}
                    </span>
                    {isToday && <span className="text-[9px] text-amber-400 font-mono font-bold">TODAY</span>}
                  </div>

                  {/* Event Badges in Cell */}
                  <div className="space-y-1 mt-1">
                    {dateMeetings.length > 0 && (
                      <div className="px-1 py-0.2 rounded text-[9px] font-semibold bg-sky-500/20 text-sky-300 truncate">
                        📅 {dateMeetings.length} Meeting
                      </div>
                    )}
                    {dateTasks.length > 0 && (
                      <div className={`px-1 py-0.2 rounded text-[9px] font-semibold truncate ${
                        dateTasks.some(t => t.riskScore?.level === 'CRITICAL') ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                      }`}>
                        ✓ {dateTasks.length} Deadline
                      </div>
                    )}
                    {dateMilestones.length > 0 && (
                      <div className="px-1 py-0.2 rounded text-[9px] font-semibold bg-purple-500/20 text-purple-300 truncate">
                        🏁 Milestone
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Date Detail View */}
        <div className="rounded-2xl glass-panel border border-slate-800 p-5 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <span className="text-xs font-mono text-amber-400 font-bold uppercase">SELECTED TIMELINE</span>
            <h3 className="text-lg font-bold text-white mt-0.5">{selectedDate}</h3>
          </div>

          {/* Meetings List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400 font-mono flex items-center gap-1.5">
              <span>📅 Meetings ({selectedEvents.dateMeetings.length})</span>
            </h4>
            {selectedEvents.dateMeetings.length === 0 ? (
              <p className="text-[11px] text-slate-400">Tidak ada meeting di tanggal ini.</p>
            ) : (
              selectedEvents.dateMeetings.map(m => (
                <div
                  key={m.id}
                  onClick={() => onOpenMeetingDetail(m.id)}
                  className="p-3 rounded-xl bg-slate-850/80 hover:bg-slate-800 border border-slate-700 cursor-pointer space-y-1"
                >
                  <div className="flex justify-between text-[11px] font-mono text-amber-400">
                    <span>{m.startTime} - {m.endTime}</span>
                  </div>
                  <h5 className="text-xs font-bold text-white">{m.title}</h5>
                  <p className="text-[11px] text-slate-400">{m.location}</p>
                </div>
              ))
            )}
          </div>

          {/* Task Deadlines List */}
          <div className="space-y-3 pt-3 border-t border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono flex items-center gap-1.5">
              <span>✓ Task Deadlines ({selectedEvents.dateTasks.length})</span>
            </h4>
            {selectedEvents.dateTasks.length === 0 ? (
              <p className="text-[11px] text-slate-400">Tidak ada deadline task di tanggal ini.</p>
            ) : (
              selectedEvents.dateTasks.map(t => (
                <div
                  key={t.id}
                  onClick={() => onOpenTaskDetail(t)}
                  className="p-3 rounded-xl bg-slate-850/80 hover:bg-slate-800 border border-slate-700 cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-mono font-bold text-amber-400">{t.taskCode}</span>
                    <span className={`px-1.5 py-0.2 rounded font-bold ${
                      t.status === 'DONE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-300'
                    }`}>
                      {t.status}
                    </span>
                  </div>
                  <h5 className="text-xs font-semibold text-white">{t.title}</h5>
                  <div className="text-[11px] text-slate-400">Due: {t.dueTime || '17:00'} • {t.progress}% complete</div>
                </div>
              ))
            )}
          </div>

          {/* Milestones List */}
          {selectedEvents.dateMilestones.length > 0 && (
            <div className="space-y-3 pt-3 border-t border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-purple-400 font-mono">
                🏁 Project Milestones ({selectedEvents.dateMilestones.length})
              </h4>
              {selectedEvents.dateMilestones.map(ms => (
                <div key={ms.id} className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/30 space-y-1">
                  <span className="text-[10px] font-mono text-purple-300 font-bold">{ms.projectCode}</span>
                  <h5 className="text-xs font-bold text-white">{ms.title}</h5>
                  <span className="text-[11px] text-slate-400">Bobot: {ms.weightPercentage}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
