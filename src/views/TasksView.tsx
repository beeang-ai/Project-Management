import React, { useState } from 'react';
import { 
  CheckSquare, Plus, Filter, LayoutGrid, List, AlertTriangle, 
  Clock, ShieldAlert, Check, ChevronRight, User as UserIcon, AlertOctagon, Flame,
  Archive, RotateCcw, Search, Calendar, FolderKanban
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { Task, TaskStatus, TaskPriority } from '../types';

interface TasksViewProps {
  onOpenTaskDetail: (task: Task) => void;
  onOpenNewTask: () => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  onOpenTaskDetail,
  onOpenNewTask
}) => {
  const { tasks, projects, users, currentUser, changeTaskStatus, archiveTask, restoreTask } = useApp();
  const [taskTab, setTaskTab] = useState<'active' | 'archive'>('active');
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [filterProject, setFilterProject] = useState<string>('ALL');
  const [filterAssignee, setFilterAssignee] = useState<string>('ALL');
  const [filterPriority, setFilterPriority] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Status columns for active board
  const columns: { id: TaskStatus; label: string; color: string; dotColor: string }[] = [
    { id: 'BACKLOG', label: 'Backlog', color: 'border-slate-700 bg-slate-900/40', dotColor: 'bg-slate-500' },
    { id: 'TO_DO', label: 'To Do', color: 'border-slate-700 bg-slate-900/40', dotColor: 'bg-amber-400' },
    { id: 'IN_PROGRESS', label: 'In Progress', color: 'border-sky-500/30 bg-sky-950/10', dotColor: 'bg-sky-400' },
    { id: 'BLOCKED', label: 'Blocked ⛔', color: 'border-rose-500/30 bg-rose-950/10', dotColor: 'bg-rose-500 animate-pulse' },
    { id: 'WAITING', label: 'Waiting ⏳', color: 'border-purple-500/30 bg-purple-950/10', dotColor: 'bg-purple-400' },
    { id: 'DONE', label: 'Completed ✓', color: 'border-emerald-500/30 bg-emerald-950/10', dotColor: 'bg-emerald-400' },
  ];

  // Active vs Archived tasks
  const activeTasks = tasks.filter(t => !t.isArchived);
  const archivedTasks = tasks.filter(t => t.isArchived);

  const displayTasks = taskTab === 'active' ? activeTasks : archivedTasks;
  const uniqueDisplayTasks = Array.from(new Map(displayTasks.map(t => [t.id, t])).values());

  // Filtering
  const filteredTasks = uniqueDisplayTasks.filter(t => {
    if (filterProject !== 'ALL' && t.projectId !== filterProject) return false;
    if (filterAssignee !== 'ALL') {
      const matchPrimary = t.assigneeId === filterAssignee;
      const matchArray = Array.isArray(t.assigneeIds) && t.assigneeIds.includes(filterAssignee);
      if (!matchPrimary && !matchArray) return false;
    }
    if (filterPriority !== 'ALL' && t.priority !== filterPriority) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchCode = t.taskCode.toLowerCase().includes(q);
      const matchDesc = t.description.toLowerCase().includes(q);
      if (!matchTitle && !matchCode && !matchDesc) return false;
    }
    return true;
  });

  const handleMarkDone = (task: Task) => {
    confetti({ particleCount: 70, spread: 50, origin: { y: 0.8 } });
    changeTaskStatus(task.id, 'DONE');
  };

  const handleArchive = async (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation();
    await archiveTask(taskId);
    confetti({ particleCount: 40, spread: 40, origin: { y: 0.8 } });
  };

  const handleRestore = async (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation();
    await restoreTask(taskId);
  };

  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case 'CRITICAL':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">CRITICAL</span>;
      case 'HIGH':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">HIGH</span>;
      case 'MEDIUM':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">MEDIUM</span>;
      case 'LOW':
        return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">LOW</span>;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <CheckSquare className="w-6 h-6 text-amber-400" />
            <span>Task Master Command</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Monitoring task operasional, manajemen blocker, eskalasi deadline, dan historical archive.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Tab Toggle: Active vs Historical Archive (10C) */}
          <div className="flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold">
            <button
              onClick={() => setTaskTab('active')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                taskTab === 'active' ? 'bg-amber-500 text-slate-950 font-bold shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Active Tasks ({activeTasks.length})
            </button>
            <button
              onClick={() => setTaskTab('archive')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg transition-all ${
                taskTab === 'archive' ? 'bg-slate-800 text-amber-300 font-bold border border-slate-700' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Historical Archive ({archivedTasks.length})</span>
            </button>
          </div>

          <button
            onClick={onOpenNewTask}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-2xl glass-panel border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari task / code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 w-44 sm:w-56"
            />
          </div>

          <select
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none"
          >
            <option value="ALL">All Projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.code}</option>
            ))}
          </select>

          <select
            value={filterAssignee}
            onChange={(e) => setFilterAssignee(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none"
          >
            <option value="ALL">All Assignees</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>

          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>
        </div>

        {taskTab === 'active' && (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              onClick={() => setViewMode('board')}
              className={`p-1.5 rounded-lg ${viewMode === 'board' ? 'bg-slate-800 text-amber-400' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg ${viewMode === 'list' ? 'bg-slate-800 text-amber-400' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* ACTIVE TASKS: KANBAN BOARD */}
      {taskTab === 'active' && viewMode === 'board' && (
        <div className="overflow-x-auto pb-6 pt-1 scroll-smooth">
          <div className="flex items-start gap-4 min-w-max">
            {columns.map(col => {
              const colTasks = filteredTasks.filter(t => t.status === col.id);

              return (
                <div 
                  key={col.id} 
                  className="flex flex-col w-[280px] min-w-[280px] sm:w-[300px] sm:min-w-[300px] flex-shrink-0 rounded-2xl bg-slate-900/70 border border-slate-800 p-3 space-y-3 shadow-sm"
                >
                  {/* Column Header */}
                  <div className={`p-3 rounded-xl border flex items-center justify-between ${col.color}`}>
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${col.dotColor}`}></span>
                      <span className="text-xs font-bold text-slate-100">{col.label}</span>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-slate-950/70 text-slate-300 border border-slate-800">
                        {colTasks.length}
                      </span>
                    </div>
                    <button
                      onClick={onOpenNewTask}
                      title={`Add task to ${col.label}`}
                      className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Tasks List */}
                  <div className="flex flex-col gap-3 min-h-[160px]">
                    {colTasks.length === 0 ? (
                      <div className="p-6 rounded-xl border border-dashed border-slate-800/80 text-center text-xs text-slate-500 font-mono flex flex-col items-center justify-center gap-1 my-auto">
                        <span>No tasks</span>
                      </div>
                    ) : (
                      colTasks.map(task => {
                        const assignee = users.find(u => u.id === task.assigneeId);
                        const proj = projects.find(p => p.id === task.projectId);

                        return (
                          <div
                            key={`task-board-${col.id}-${task.id}`}
                            onClick={() => onOpenTaskDetail(task)}
                            className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-400/50 hover:bg-slate-850/90 cursor-pointer space-y-2.5 transition-all duration-150 text-xs group shadow-sm flex flex-col justify-between"
                          >
                            {/* Header: Task Code & Priority */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-950 text-amber-400 border border-slate-800">
                                {task.taskCode}
                              </span>
                              {getPriorityBadge(task.priority)}
                            </div>

                            {/* Title */}
                            <h4 className="font-semibold text-slate-100 line-clamp-2 leading-relaxed group-hover:text-amber-300 transition-colors">
                              {task.title}
                            </h4>

                            {/* Project Name if available */}
                            {proj && (
                              <div className="text-[11px] text-slate-400 font-medium truncate flex items-center gap-1">
                                <FolderKanban className="w-3 h-3 text-slate-500 flex-shrink-0" />
                                <span className="truncate">{proj.name}</span>
                              </div>
                            )}

                            {/* Blocked Reason Alert */}
                            {task.status === 'BLOCKED' && task.blockedReason && (
                              <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-500/30 text-[11px] text-rose-300 leading-snug">
                                <strong className="font-bold block mb-0.5">⛔ Blocker:</strong>
                                <span>{task.blockedReason}</span>
                              </div>
                            )}

                            {/* Waiting For Alert */}
                            {task.status === 'WAITING' && task.waitingFor && (
                              <div className="p-2.5 rounded-lg bg-purple-950/40 border border-purple-500/30 text-[11px] text-purple-300 leading-snug">
                                <strong className="font-bold block mb-0.5">⏳ Menunggu:</strong>
                                <span>{task.waitingFor}</span>
                              </div>
                            )}

                            {/* Footer: Assignee & Due Date */}
                            <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px]">
                              {(() => {
                                const rawIds = task.assigneeIds && task.assigneeIds.length > 0 ? task.assigneeIds : (task.assigneeId ? [task.assigneeId] : []);
                                const taskAssignees = users.filter(u => rawIds.includes(u.id));
                                
                                return (
                                  <div className="flex items-center gap-1 text-slate-300 min-w-0 pr-2">
                                    <div className="flex -space-x-1.5 overflow-hidden flex-shrink-0">
                                      {taskAssignees.slice(0, 3).map(u => (
                                        <img 
                                          key={u.id}
                                          src={u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'} 
                                          alt={u.name} 
                                          title={u.name}
                                          className="w-4 h-4 rounded-full object-cover border border-slate-800" 
                                        />
                                      ))}
                                    </div>
                                    <span className="truncate text-[11px]">
                                      {taskAssignees.length === 0 
                                        ? 'Unassigned' 
                                        : taskAssignees.length === 1 
                                          ? taskAssignees[0].name 
                                          : `${taskAssignees[0].name} +${taskAssignees.length - 1}`}
                                    </span>
                                  </div>
                                );
                              })()}
                              
                              <div className="flex items-center gap-1 text-slate-400 font-mono text-[10px] flex-shrink-0">
                                <Calendar className="w-3 h-3 text-slate-500" />
                                <span>{task.dueDate}</span>
                              </div>
                            </div>

                            {/* Archive button on completed tasks (10C) */}
                            {task.status === 'DONE' && (
                              <div className="pt-2 border-t border-slate-800 flex justify-end">
                                <button
                                  onClick={(e) => handleArchive(e, task.id)}
                                  title="Pindahkan ke Historical Archive"
                                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-amber-300 text-[10px] font-semibold border border-slate-700 transition-colors"
                                >
                                  <Archive className="w-3 h-3" />
                                  <span>Archive</span>
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ACTIVE TASKS: LIST VIEW */}
      {taskTab === 'active' && viewMode === 'list' && (
        <div className="rounded-2xl glass-panel border border-slate-800 divide-y divide-slate-800 overflow-hidden text-xs">
          {filteredTasks.map(task => {
            const rawIds = task.assigneeIds && task.assigneeIds.length > 0 ? task.assigneeIds : (task.assigneeId ? [task.assigneeId] : []);
            const taskAssignees = users.filter(u => rawIds.includes(u.id));
            const assigneeNames = taskAssignees.map(u => u.name).join(', ') || 'Unassigned';
            const proj = projects.find(p => p.id === task.projectId);

            return (
              <div
                key={`task-list-${task.id}`}
                onClick={() => onOpenTaskDetail(task)}
                className="p-4 hover:bg-slate-850/50 cursor-pointer flex items-center justify-between gap-4 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[10px] text-amber-400 font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                    {task.taskCode}
                  </span>
                  <div>
                    <div className="font-semibold text-white">{task.title}</div>
                    <div className="text-[11px] text-slate-400">{proj?.name} • PIC: {assigneeNames}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {getPriorityBadge(task.priority)}
                  <span className="font-mono text-slate-400 text-[11px]">{task.dueDate}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 font-mono font-bold text-slate-300 text-[10px]">
                    {task.status}
                  </span>
                  {task.status === 'DONE' && (
                    <button
                      onClick={(e) => handleArchive(e, task.id)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-300"
                      title="Archive Task"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* HISTORICAL ARCHIVE VIEW (Master Prompt Section 10C) */}
      {taskTab === 'archive' && (
        <div className="space-y-4 animate-fade-in">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center justify-between">
            <span>
              📦 <strong>Historical Archive</strong>: Task yang telah selesai (DONE) diarsipkan untuk menjaga dashboard aktif tetap bersih tanpa menghilangkan audit log & historical reports.
            </span>
          </div>

          <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-900 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3.5 pl-5">Task Code & Title</th>
                  <th className="p-3.5">Project</th>
                  <th className="p-3.5">Assignee</th>
                  <th className="p-3.5">Completed Date</th>
                  <th className="p-3.5">Archived At</th>
                  <th className="p-3.5 text-right pr-5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Tidak ada archived tasks.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map(task => {
                    const assignee = users.find(u => u.id === task.assigneeId);
                    const proj = projects.find(p => p.id === task.projectId);

                    return (
                      <tr key={`task-archive-${task.id}`} className="hover:bg-slate-850/40 transition-colors">
                        <td className="p-3.5 pl-5 cursor-pointer" onClick={() => onOpenTaskDetail(task)}>
                          <div className="font-bold text-white">{task.title}</div>
                          <span className="text-[10px] font-mono text-amber-400 font-semibold">{task.taskCode}</span>
                        </td>
                        <td className="p-3.5 text-slate-400">{proj?.code}</td>
                        <td className="p-3.5 text-slate-300">{assignee?.name}</td>
                        <td className="p-3.5 font-mono text-emerald-400">{task.completedDate ? task.completedDate.split('T')[0] : '-'}</td>
                        <td className="p-3.5 font-mono text-slate-400">{task.archivedAt ? new Date(task.archivedAt).toLocaleDateString('id-ID') : '-'}</td>
                        <td className="p-3.5 text-right pr-5">
                          <button
                            onClick={(e) => handleRestore(e, task.id)}
                            className="flex items-center gap-1 ml-auto px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold border border-slate-700"
                          >
                            <RotateCcw className="w-3 h-3 text-sky-400" />
                            <span>Restore to Active</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
